import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import worker from '../apps/worker/src/index.ts';
import {
  policyFor,
  gatewayCredentials,
  assertApprovedRouteAvailable,
  buildTraceRecord,
  buildPrismRequest,
  FAILURE_LABELS,
} from '../apps/worker/src/prism.ts';

const root = path.resolve(import.meta.dirname, '..');
const field = JSON.parse(fs.readFileSync(path.join(root,'fixtures/harpers-ferry/candidate_field.json'),'utf8'));
const gatherer = JSON.parse(fs.readFileSync(path.join(root,'fixtures/harpers-ferry/gatherer.json'),'utf8'));
const synthOutput = JSON.parse(fs.readFileSync(path.join(root,'fixtures/harpers-ferry/synth_output.json'),'utf8'));

function jsonReq(url, body) { return new Request(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}); }

const PRISM_ENV = { PRISM_BASE_URL: 'https://prism.test', PRISM_API_KEY: 'test-key' };

function mockPrism(handler) {
  const realFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (input, init) => {
    const url = String(input);
    calls.push({ url, init });
    if (url.endsWith('/v1/complete')) return handler({ url, init });
    throw new Error(`unexpected fetch to ${url}`);
  };
  return { calls: () => calls, restore: () => { globalThis.fetch = realFetch; } };
}

function prismSuccess(output, overrides = {}) {
  return Response.json({
    ok: true,
    output,
    model_route: { policy: 'near-field-production-v1', attempt: 1, provider_class: 'primary', model_id: 'model-x' },
    usage: { latency_ms: 500, input_tokens: 100, output_tokens: 200, cost_class: 'low' },
    validation: { schema: 'pass', semantic: 'pass' },
    trace_id: 'trace-prism-1',
    ...overrides,
  }, { status: overrides.status ?? 200, headers: { 'content-type': 'application/json' } });
}

function prismError(label, overrides = {}) {
  return Response.json({
    ok: false,
    error: { label, message: `gateway ${label}`, retryable: false },
    trace_id: 'trace-prism-1',
    ...overrides,
  }, { status: overrides.status ?? 400, headers: { 'content-type': 'application/json' } });
}

const LABEL_EXPECTATIONS = {
  deadline_exceeded: { status: 502, action: 'recovery_degraded' },
  provider_unavailable: { status: 502, action: 'recovery_degraded' },
  rate_limited: { status: 502, action: 'recovery_degraded' },
  invalid_output: { status: 422, action: 'recovery_degraded' },
  policy_blocked: { status: 422, action: 'hard_stop' },
  upstream_bad_request: { status: 422, action: 'hard_stop' },
  internal_error: { status: 502, action: 'recovery_degraded' },
};

// ── contract tests: every failure label maps to the correct Worker action ──
for (const [label, expected] of Object.entries(LABEL_EXPECTATIONS)) {
  test(`prism contract: ${label} -> ${expected.status} ${expected.action}`, async () => {
    const m = mockPrism(() => prismError(label));
    try {
      const res = await worker.fetch(jsonReq('https://nf.test/api/gather', { run_id: 'R-PRISM', field }), PRISM_ENV);
      assert.equal(res.status, expected.status, `${label} should map to ${expected.status}`);
      const body = await res.json();
      assert.equal(body.trace_id, 'trace-prism-1');
      assert.ok(body.error, `${label} should carry an error message`);
    } finally { m.restore(); }
  });
}

test('prism contract: invalid_output is not retried with the same prompt (single gateway call)', async () => {
  const m = mockPrism(() => prismError('invalid_output'));
  try {
    const res = await worker.fetch(jsonReq('https://nf.test/api/gather', { run_id: 'R-NORETRY', field }), PRISM_ENV);
    assert.equal(res.status, 422);
    assert.equal(m.calls().length, 1, 'invalid_output must trigger exactly one gateway call, no retry');
  } finally { m.restore(); }
});

// ── successful replay fixtures: gatherer + synthesizer ──
test('prism: successful gatherer replay returns validated output with meta', async () => {
  const m = mockPrism(() => prismSuccess(gatherer));
  try {
    const res = await worker.fetch(jsonReq('https://nf.test/api/gather', { run_id: 'R-GATHER', field, anchor_granularity: 'town' }), PRISM_ENV);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.run_id, 'R-GATHER');
    assert.deepEqual(body.gatherer, gatherer);
    assert.equal(body.meta.provider_class, 'primary');
    assert.equal(body.meta.attempt, 1);
    assert.equal(body.meta.model_id, 'model-x');
    assert.equal(body.meta.schema, 'pass');
    assert.equal(body.meta.semantic, 'pass');
    assert.equal(body.trace_id, 'trace-prism-1');
  } finally { m.restore(); }
});

test('prism: successful synthesizer replay returns validated output', async () => {
  const movement = { state: 'RELATIONAL_UNVERIFIED', route_verified: false, order: ['P01','P02','P03'], total_distance_m: 400, legs: [{from:'P01',to:'P02',distance_m:180},{from:'P02',to:'P03',distance_m:220}] };
  const m = mockPrism(() => prismSuccess(synthOutput));
  try {
    const res = await worker.fetch(jsonReq('https://nf.test/api/synthesize', { run_id: 'R-SYNTH', field, gatherer, movement }), PRISM_ENV);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.run_id, 'R-SYNTH');
    assert.equal(body.result.paragraph, synthOutput.paragraph);
    assert.equal(body.result.bindings.length, 3);
    assert.equal(body.trace_id, 'trace-prism-1');
  } finally { m.restore(); }
});

// ── integration test: Worker receives only a validated result ──
test('prism integration: handler passes gateway-validated output through unchanged', async () => {
  const m = mockPrism(() => prismSuccess(gatherer));
  try {
    const res = await worker.fetch(jsonReq('https://nf.test/api/gather', { run_id: 'R-VALIDATED', field }), PRISM_ENV);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.deepEqual(body.gatherer.selected_places.map(p => p.place_id), ['P01','P02','P03']);
    assert.deepEqual(body.gatherer.selected_places[0].facts.map(f => f.text), gatherer.selected_places[0].facts.map(f => f.text));
    assert.equal(Object.keys(body).sort().join(','), ['gatherer','meta','run_id','trace_id'].sort().join(','));
  } finally { m.restore(); }
});

test('prism integration: degraded gateway output is bounded, never fabricated prose', async () => {
  const m = mockPrism(() => prismError('deadline_exceeded'));
  try {
    const res = await worker.fetch(jsonReq('https://nf.test/api/synthesize', { run_id: 'R-DEGRADED', field, gatherer, movement: { state: 'NONE', route_verified: false, order: ['P01'], total_distance_m: 0, legs: [] } }), PRISM_ENV);
    assert.equal(res.status, 502);
    const body = await res.json();
    assert.equal(body.error, 'gateway deadline_exceeded');
    assert.equal(typeof body.result, 'object');
    assert.equal(body.result.paragraph, 'The encounter could not be completed at this time. Try again later.');
  } finally { m.restore(); }
});

test('prism integration: hard_stop gateway output returns no content', async () => {
  const m = mockPrism(() => prismError('policy_blocked'));
  try {
    const res = await worker.fetch(jsonReq('https://nf.test/api/gather', { run_id: 'R-HARDSTOP', field }), PRISM_ENV);
    assert.equal(res.status, 422);
    const body = await res.json();
    assert.equal(body.error, 'gateway policy_blocked');
    assert.equal(body.gatherer, undefined);
  } finally { m.restore(); }
});

// ── specific scenario tests ──
test('prism: deadline_exceeded (timeout) maps to 502 degraded', async () => {
  const m = mockPrism(() => prismError('deadline_exceeded'));
  try {
    const res = await worker.fetch(jsonReq('https://nf.test/api/gather', { run_id: 'R-TIMEOUT', field }), PRISM_ENV);
    assert.equal(res.status, 502);
  } finally { m.restore(); }
});

test('prism: rate_limited maps to 502 degraded', async () => {
  const m = mockPrism(() => prismError('rate_limited'));
  try {
    const res = await worker.fetch(jsonReq('https://nf.test/api/gather', { run_id: 'R-RATE', field }), PRISM_ENV);
    assert.equal(res.status, 502);
  } finally { m.restore(); }
});

test('prism: provider_unavailable maps to 502 degraded', async () => {
  const m = mockPrism(() => prismError('provider_unavailable'));
  try {
    const res = await worker.fetch(jsonReq('https://nf.test/api/gather', { run_id: 'R-PROVIDER', field }), PRISM_ENV);
    assert.equal(res.status, 502);
  } finally { m.restore(); }
});

test('prism: malformed output (invalid_output) maps to 422 degraded', async () => {
  const m = mockPrism(() => prismError('invalid_output'));
  try {
    const res = await worker.fetch(jsonReq('https://nf.test/api/gather', { run_id: 'R-MALFORMED', field }), PRISM_ENV);
    assert.equal(res.status, 422);
  } finally { m.restore(); }
});

// ── structured trace record: reconstructs route selection without retaining content/PII ──
test('trace record: buildTraceRecord carries route selection, no prompt/location/PII', () => {
  const record = buildTraceRecord({
    trace_id: 'trace-abc',
    task: 'nearby_gatherer',
    policy: 'near-field-production-v1',
    outcome: 'validated',
    provider_class: 'primary',
    attempt: 1,
    model_id: 'model-x',
    latency_ms: 500,
    cost_class: 'low',
  });
  assert.equal(record.trace_id, 'trace-abc');
  assert.equal(record.task, 'nearby_gatherer');
  assert.equal(record.policy, 'near-field-production-v1');
  assert.equal(record.outcome, 'validated');
  assert.equal(record.provider_class, 'primary');
  assert.equal(record.attempt, 1);
  assert.equal(record.model_id, 'model-x');
  assert.equal(record.latency_ms, 500);
  assert.equal(record.cost_class, 'low');
  assert.equal(record.input, undefined);
  assert.equal(record.lat, undefined);
  assert.equal(record.lon, undefined);
  assert.equal(record.label, undefined);
  assert.match(record.timestamp, /^\d{4}-\d{2}-\d{2}T/);
});

test('trace record: hard_stop outcome carries the failure label', () => {
  const record = buildTraceRecord({
    trace_id: 'trace-def',
    task: 'nearby_synthesizer',
    policy: 'near-field-production-v1',
    outcome: 'hard_stop',
    label: 'policy_blocked',
  });
  assert.equal(record.outcome, 'hard_stop');
  assert.equal(record.label, 'policy_blocked');
  assert.equal(record.provider_class, undefined);
});

// ── deployment configuration validation ──
test('deployment config: assertApprovedRouteAvailable throws when PRISM_BASE_URL is missing', () => {
  assert.throws(() => assertApprovedRouteAvailable({}), /No approved model route available/);
  assert.throws(() => assertApprovedRouteAvailable({ PRISM_BASE_URL: undefined }), /No approved model route available/);
});

test('deployment config: assertApprovedRouteAvailable does not throw when PRISM_BASE_URL is set', () => {
  assert.doesNotThrow(() => assertApprovedRouteAvailable({ PRISM_BASE_URL: 'https://prism.test' }));
  assert.doesNotThrow(() => assertApprovedRouteAvailable(PRISM_ENV));
});

test('deployment config: gatewayCredentials returns null without PRISM_BASE_URL', () => {
  assert.equal(gatewayCredentials({}), null);
  assert.equal(gatewayCredentials({ PRISM_API_KEY: 'k' }), null);
});

test('deployment config: gatewayCredentials returns baseUrl and apiKey when configured', () => {
  const creds = gatewayCredentials({ PRISM_BASE_URL: 'https://prism.test/', PRISM_API_KEY: 'k9' });
  assert.equal(creds.baseUrl, 'https://prism.test');
  assert.equal(creds.apiKey, 'k9');
});

test('deployment config: buildPrismRequest builds a policy-bound request without PII', () => {
  const req = buildPrismRequest('nearby_gatherer', { system: 'secret prompt', payload: { lat: 39.3 } }, 'trace-123');
  assert.equal(req.task, 'nearby_gatherer');
  assert.equal(req.policy, 'near-field-production-v1');
  assert.equal(req.trace_id, 'trace-123');
  assert.equal(req.constraints.language, 'en');
  assert.equal(req.constraints.max_output_tokens, 1200);
  assert.equal(req.constraints.deadline_ms, 18000);
  assert.equal(req.input.system, 'secret prompt');
});

// ── health endpoint reports prism ──
test('health: prism is true when PRISM_BASE_URL is configured', async () => {
  const res = await worker.fetch(new Request('https://worker.test/health'), PRISM_ENV);
  const body = await res.json();
  assert.equal(res.status, 200);
  assert.equal(body.prism, true);
});

test('health: prism is false when PRISM_BASE_URL is not configured', async () => {
  const res = await worker.fetch(new Request('https://worker.test/health'), {});
  const body = await res.json();
  assert.equal(res.status, 200);
  assert.equal(body.prism, false);
});

// ── all 7 failure labels are defined ──
test('prism: FAILURE_LABELS contains all 7 expected labels', () => {
  assert.deepEqual(FAILURE_LABELS, [
    'deadline_exceeded',
    'provider_unavailable',
    'rate_limited',
    'invalid_output',
    'policy_blocked',
    'upstream_bad_request',
    'internal_error',
  ]);
});

// ── policyFor: direct unit coverage of every label ──
test('policyFor: maps each label to the correct action and status', () => {
  for (const [label, expected] of Object.entries(LABEL_EXPECTATIONS)) {
    const action = policyFor({ ok: false, label: label });
    assert.equal(action.action, expected.action, `${label} action`);
    assert.equal(action.status, expected.status, `${label} status`);
  }
});

test('policyFor: ok with passing validation returns validated', () => {
  const action = policyFor({ ok: true, validation: { schema: 'pass', semantic: 'pass' } });
  assert.equal(action.action, 'return_validated');
  assert.equal(action.status, 200);
});

test('policyFor: ok with failing validation returns degraded 422', () => {
  const action = policyFor({ ok: true, validation: { schema: 'fail', semantic: 'pass' } });
  assert.equal(action.action, 'recovery_degraded');
  assert.equal(action.status, 422);
});
