import { buildMockResponse } from './mockData.js';

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';
export const USE_MOCK =
  import.meta.env.VITE_USE_MOCK === 'true' || !API_BASE_URL;

export const ENDPOINTS = {
  generateLab: '/generate-lab',
  verifyFlag: '/verify-flag',
};

export class ApiError extends Error {
  constructor(message, { kind = 'api', status, details } = {}) {
    super(message);
    this.name = 'ApiError';
    this.kind = kind;
    this.status = status;
    this.details = details;
  }
}

function classifyError(status, data) {
  const message =
    data?.message || data?.error || `Request failed (status ${status}).`;
  const kind = data?.kind || 'api';
  return new ApiError(message, { kind, status, details: data });
}

async function request(path, { method = 'POST', body } = {}) {
  let res;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Could not reach the backend server on port 5000.', {
      kind: 'network',
    });
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    /* response had no JSON body */
  }

  if (!res.ok) throw classifyError(res.status, data);
  return data;
}

function normalizeLab(raw) {
  const b = raw?.briefing ?? {};
  const l = raw?.lab ?? {};
  const t = raw?.telemetry;

  return {
    id: raw?.id ?? null,
    briefing: {
      name: b.name,
      category: b.category,
      explanation: b.explanation,
      howItWorks: b.how_it_works,
      impact: b.impact,
      securityInfo: b.security_info ?? [],
    },
    lab: { language: l.language ?? 'text', code: l.code ?? '' },
    quiz: (raw?.quiz ?? []).map((q, i) => ({
      id: q.id ?? `q${i}`,
      question: q.question,
      options: q.options ?? [],
      answerIndex: q.answer_index,
      explanation: q.explanation,
    })),
    telemetry: t
      ? {
          stepsExecuted: t.steps_executed,
          totalCostUsd: t.total_cost_usd,
          receiptSignature: t.receipt_signature,
        }
      : null,
    meta: { source: raw?.__mock ? 'mock' : 'backend' },
  };
}

export async function generateLab(topic) {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 900));
    return normalizeLab(buildMockResponse(topic));
  }
  const data = await request(ENDPOINTS.generateLab, { body: { topic } });
  return normalizeLab(data);
}

export async function verifyFlag(flag, labId) {
  if (USE_MOCK) {
    throw new ApiError(
      'Flag verification needs the backend, which is not connected yet.',
      { kind: 'not_connected' }
    );
  }
  const data = await request(ENDPOINTS.verifyFlag, { body: { flag, labId } });
  return { correct: Boolean(data?.correct), message: data?.message };
}