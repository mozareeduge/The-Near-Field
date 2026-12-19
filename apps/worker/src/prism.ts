// mozare-prism gateway client and policy table for Near Field.
//
// The Worker talks to mozare-prism (a VM service) through one versioned,
// HTTP-JSON contract (Plan A §A3). Provider credentials, retries, and the
// primary → fallback → recovery → hard-stop chain (Plan A §A4) live on the
// gateway, never in this Worker or in the browser bundle.
//
// This module is free of Workers-runtime APIs so it can be unit-tested by
// mocking globalThis.fetch. It does not import round2.ts, avoiding a circular
// dependency (round2.ts imports this module's helpers only via the handlers).

export type FailureLabel =
  | 'deadline_exceeded'
  | 'provider_unavailable'
  | 'rate_limited'
  | 'invalid_output'
  | 'policy_blocked'
  | 'upstream_bad_request'
  | 'internal_error';

export const FAILURE_LABELS: FailureLabel[] = [
  'deadline_exceeded',
  'provider_unavailable',
  'rate_limited',
  'invalid_output',
  'policy_blocked',
  'upstream_bad_request',
  'internal_error',
];

export type ProviderClass = 'primary' | 'fallback' | 'recovery';

export interface PrismModelRoute {
  policy: string;
  attempt: number;
  provider_class: ProviderClass;
  model_id: string;
}

export interface PrismUsage {
  latency_ms: number;
  input_tokens: number;
  output_tokens: number;
  cost_class: 'low' | 'medium' | 'high' | 'unknown';
}

export interface PrismValidation {
  schema: 'pass' | 'fail';
  semantic: 'pass' | 'fail';
}

export interface PrismRequest {
  task: 'nearby_gatherer' | 'nearby_synthesizer';
  policy: string;
  input: unknown;
  constraints: {
    language: string;
    max_output_tokens: number;
    deadline_ms: number;
  };
  trace_id: string;
}

export interface PrismSuccessResponse {
  ok: true;
  output: unknown;
  model_route: PrismModelRoute;
  usage: PrismUsage;
  validation: PrismValidation;
  trace_id: string;
}

export interface PrismErrorBody {
  ok: false;
  error: { label: FailureLabel; message: string; retryable: boolean };
  trace_id: string;
}

export type PrismResponse = PrismSuccessResponse | PrismErrorBody;

export interface GatewayCredentials {
  baseUrl: string;
  apiKey?: string;
}

export class PrismError extends Error {
  readonly label: FailureLabel;
  readonly retryable: boolean;
  readonly traceId: string;
  constructor(label: FailureLabel, message: string, retryable: boolean, traceId: string) {
    super(message);
    this.name = 'PrismError';
    this.label = label;
    this.retryable = retryable;
    this.traceId = traceId;
  }
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}

const GATEWAY_POLICY = 'near-field-production-v1';
const DEFAULT_CONSTRAINTS = { language: 'en', max_output_tokens: 1200, deadline_ms: 18000 };

// Plan A §A4: the fallback chain as a policy table (data, not scattered
// conditionals). The gateway implements these stages; this Worker references
// the table to interpret gateway outcomes and map them to user-facing states.
export interface PolicyStage {
  stage: 'primary' | 'fallback' | 'recovery' | 'hard_stop';
  purpose: string;
  entry: string[];
  exit: string[];
  userFacing: string;
}

export const POLICY_TABLE: PolicyStage[] = [
  {
    stage: 'primary',
    purpose: 'Best approved model for literary quality and structured compliance',
    entry: ['Normal request'],
    exit: ['Valid output before deadline'],
    userFacing: 'Full encounter',
  },
  {
    stage: 'fallback',
    purpose: 'Approved lower-cost or more available model',
    entry: ['Primary transport failure', 'timeout', 'provider rate limit'],
    exit: ['Valid output before remaining deadline'],
    userFacing: 'Full encounter with the same interaction contract',
  },
  {
    stage: 'recovery',
    purpose: 'Deterministic or constrained recovery path',
    entry: ['All model attempts fail', 'output cannot be validated'],
    exit: ['Bounded field summary or prewritten system message'],
    userFacing: 'A clear degraded encounter, never invented prose',
  },
  {
    stage: 'hard_stop',
    purpose: 'Protect system and audience',
    entry: ['Policy violation', 'malformed request', 'budget breach', 'repeated invalid output'],
    exit: ['No generated content'],
    userFacing: 'Honest error state with restart path',
  },
];

// Maps a gateway outcome to the Worker's user-facing action.
// Retryable labels are gateway-side transport/provider failures the gateway
// already retried; if it still reports them, the Worker degrades.
// invalid_output is never retried with the same prompt (Plan A §A2).
export interface PolicyAction {
  action: 'return_validated' | 'recovery_degraded' | 'hard_stop';
  status: number;
  reason: string;
  stage: 'primary' | 'fallback' | 'recovery' | 'hard_stop';
}

export function policyFor(outcome: {
  ok: boolean;
  label?: FailureLabel;
  validation?: 'pass' | 'fail';
}): PolicyAction {
  if (outcome.ok && outcome.validation?.schema === 'pass' && outcome.validation?.semantic === 'pass') {
    return { action: 'return_validated', status: 200, reason: 'validated gateway output', stage: 'primary' };
  }
  if (!outcome.ok) {
    switch (outcome.label) {
      case 'policy_blocked':
      case 'upstream_bad_request':
        return { action: 'hard_stop', status: 422, reason: `gateway ${outcome.label}`, stage: 'hard_stop' };
      case 'invalid_output':
        return { action: 'recovery_degraded', status: 422, reason: 'invalid model output (not retried)', stage: 'recovery' };
      case 'provider_unavailable':
      case 'rate_limited':
      case 'deadline_exceeded':
      case 'internal_error':
        return { action: 'recovery_degraded', status: 502, reason: `gateway ${outcome.label}`, stage: 'recovery' };
      default:
        return { action: 'recovery_degraded', status: 502, reason: 'gateway failure', stage: 'recovery' };
    }
  }
  // ok === true but validation failed
  return { action: 'recovery_degraded', status: 422, reason: 'gateway output failed validation', stage: 'recovery' };
}

export function gatewayCredentials(env: {
  PRISM_BASE_URL?: string;
  PRISM_API_KEY?: string;
}): GatewayCredentials | null {
  if (!env.PRISM_BASE_URL) return null;
  return { baseUrl: env.PRISM_BASE_URL.replace(/\/+$/, ''), apiKey: env.PRISM_API_KEY };
}

// Deployment configuration validation: fails if no approved route is available.
export function assertApprovedRouteAvailable(env: { PRISM_BASE_URL?: string }): void {
  if (!env.PRISM_BASE_URL) {
    throw new Error('No approved model route available: PRISM_BASE_URL is not configured');
  }
}

export function buildPrismRequest(
  task: 'nearby_gatherer' | 'nearby_synthesizer',
  input: unknown,
  traceId: string,
  constraints: Partial<{ language: string; max_output_tokens: number; deadline_ms: number }> = {},
): PrismRequest {
  return {
    task,
    policy: GATEWAY_POLICY,
    input,
    constraints: { ...DEFAULT_CONSTRAINTS, ...constraints },
    trace_id: traceId,
  };
}

export async function prismCall(
  env: { PRISM_BASE_URL?: string; PRISM_API_KEY?: string },
  task: 'nearby_gatherer' | 'nearby_synthesizer',
  input: unknown,
  traceId: string,
  constraints?: Partial<{ language: string; max_output_tokens: number; deadline_ms: number }>,
): Promise<PrismSuccessResponse> {
  const creds = gatewayCredentials(env);
  if (!creds) throw new PrismError('internal_error', 'PRISM_BASE_URL is not configured', false, traceId);

  const url = `${creds.baseUrl}/v1/complete`;
  const body = JSON.stringify(buildPrismRequest(task, input, traceId, constraints));
  const headers: Record<string, string> = { 'content-type': 'application/json; charset=utf-8' };
  if (creds.apiKey) headers['authorization'] = `Bearer ${creds.apiKey}`;

  let res: Response;
  try {
    res = await fetch(url, { method: 'POST', headers, body });
  } catch (error) {
    throw new PrismError(
      'provider_unavailable',
      `gateway transport failure: ${error instanceof Error ? error.message : String(error)}`,
      false,
      traceId,
    );
  }

  let raw: unknown;
  try {
    raw = await res.json();
  } catch {
    raw = null;
  }

  if (!res.ok) {
    const err = isRecord(raw) && isRecord((raw as Record<string, unknown>).error)
      ? ((raw as Record<string, unknown>).error as Record<string, unknown>)
      : {};
    const label =
      typeof err.label === 'string' && FAILURE_LABELS.includes(err.label as FailureLabel)
        ? (err.label as FailureLabel)
        : 'internal_error';
    throw new PrismError(
      label,
      typeof err.message === 'string' ? err.message : String(raw ?? ''),
      Boolean(err.retryable),
      isRecord(raw) && typeof raw.trace_id === 'string' ? (raw.trace_id as string) : traceId,
    );
  }

  if (!isRecord(raw) || (raw as Record<string, unknown>).ok !== true) {
    throw new PrismError(
      'internal_error',
      'gateway returned a non-success response without a typed failure',
      false,
      isRecord(raw) && typeof (raw as Record<string, unknown>).trace_id === 'string'
        ? ((raw as Record<string, unknown>).trace_id as string)
        : traceId,
    );
  }

  const success = raw as PrismSuccessResponse;
  return {
    ok: true,
    output: success.output,
    model_route: success.model_route,
    usage: success.usage,
    validation: success.validation,
    trace_id: success.trace_id || traceId,
  };
}

export interface TraceRecord {
  trace_id: string;
  task: string;
  policy: string;
  provider_class?: ProviderClass;
  attempt?: number;
  model_id?: string;
  latency_ms?: number;
  cost_class?: string;
  outcome: 'validated' | 'recovery' | 'hard_stop';
  label?: FailureLabel;
  timestamp: string;
}

// Structured trace: reconstructs which route was selected without retaining
// unnecessary content (no prompts, no user location, no PII).
export function buildTraceRecord(fields: {
  trace_id: string;
  task: string;
  policy: string;
  outcome: 'validated' | 'recovery' | 'hard_stop';
  provider_class?: ProviderClass;
  attempt?: number;
  model_id?: string;
  latency_ms?: number;
  cost_class?: string;
  label?: FailureLabel;
}): TraceRecord {
  return {
    trace_id: fields.trace_id,
    task: fields.task,
    policy: fields.policy,
    provider_class: fields.provider_class,
    attempt: fields.attempt,
    model_id: fields.model_id,
    latency_ms: fields.latency_ms,
    cost_class: fields.cost_class,
    outcome: fields.outcome,
    label: fields.label,
    timestamp: new Date().toISOString(),
  };
}
