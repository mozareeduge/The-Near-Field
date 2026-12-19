import type { CandidateField, SearchResult, GathererOutput, ModelMeta, Movement, NearbyFieldSynthesis, RouteGeometry } from './types';

const API_BASE = (import.meta.env.VITE_API_BASE || 'http://localhost:8787').replace(/\/$/, '');
const API_TIMEOUT_MS = 30000;

// Merge several AbortSignals into one: aborts when any input aborts.
function mergeSignals(...signals: (AbortSignal | undefined)[]): AbortSignal {
  const controller = new AbortController();
  const abort = () => controller.abort();
  for (const s of signals) {
    if (!s) continue;
    if (s.aborted) { abort(); break; }
    s.addEventListener('abort', abort, { once: true });
  }
  return controller.signal;
}

// Fetch with a hard timeout so a hung API call can never freeze the encounter.
async function fetchWithTimeout(input: RequestInfo | URL, init: RequestInit, signal?: AbortSignal): Promise<Response> {
  const timeoutSignal = mergeSignals(signal);
  const timer = setTimeout(() => timeoutSignal.abort(), API_TIMEOUT_MS);
  try {
    return await fetch(input, { ...init, signal: timeoutSignal });
  } finally {
    clearTimeout(timer);
  }
}

export async function searchPlaces(query: string, signal?: AbortSignal, proximity?: { lat: number; lon: number }) {
  const url = new URL(`${API_BASE}/api/search`);
  url.searchParams.set('q', query);
  if (proximity) url.searchParams.set('proximity', `${proximity.lon},${proximity.lat}`);
  const response = await fetchWithTimeout(url, { signal }, signal);
  if (!response.ok) throw new Error(`Search failed (${response.status})`);
  const data = await response.json() as { results: SearchResult[]; provider: string; error?: string };
  return data;
}

export async function fetchField(anchor: { label: string | null; coordinate: { lat: number; lon: number } }, signal?: AbortSignal) {
  // POST with a JSON body, not GET with the coordinate in the query string --
  // an exact location must not land in browser history, server access logs,
  // or a Referer header.
  // Preserve the participant's local calendar date instead of silently using
  // the Worker's UTC date near midnight.
  const d = new Date();
  const localDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const response = await fetchWithTimeout(`${API_BASE}/api/field`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ lat: anchor.coordinate.lat, lon: anchor.coordinate.lon, label: anchor.label, date: localDate }),
  }, signal);
  const data = await response.json() as CandidateField & { error?: string };
  if (!response.ok) throw new Error(data.error || `Field retrieval failed (${response.status})`);
  return data;
}


async function postJson<T>(path: string, body: unknown, signal?: AbortSignal): Promise<T> {
  const response = await fetchWithTimeout(`${API_BASE}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  }, signal);
  const data = await response.json() as T & { error?: string };
  if (!response.ok) throw new Error(data.error || `${path} failed (${response.status})`);
  return data;
}

export function runGatherer(input: { run_id: string; field: CandidateField; anchor_granularity: string }, signal?: AbortSignal) {
  return postJson<{run_id:string;gatherer:GathererOutput;meta:ModelMeta}>('/api/gather', input, signal);
}

export function computeMovement(input: { anchor: {lat:number;lon:number}; field: CandidateField; gatherer: GathererOutput }, signal?: AbortSignal) {
  return postJson<{movement:Movement;route_geometry:RouteGeometry|null;provider_meta:Record<string,unknown>}>('/api/movement', input, signal);
}

export function runSynthesizer(input: { run_id:string; field:CandidateField; gatherer:GathererOutput; movement:Movement }, signal?: AbortSignal) {
  return postJson<{run_id:string;result:NearbyFieldSynthesis;meta:ModelMeta}>('/api/synthesize', input, signal);
}
