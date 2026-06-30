// ============================================================
// API MODULE — All backend calls
// ✅ Local AI only (Qwen2.5:7b via Ollama)
// ✅ No Anthropic. No Claude. No external AI API.
// ============================================================
'use strict';

const API_BASE = '/api';

const api = {
  _token: () => localStorage.getItem('fm_token'),

  _headers() {
    const h = { 'Content-Type': 'application/json' };
    const t = this._token();
    if (t) h['Authorization'] = `Bearer ${t}`;
    return h;
  },

  async _req(method, path, body) {
    const opts = { method, headers: this._headers() };
    if (body) opts.body = JSON.stringify(body);
    const res  = await fetch(API_BASE + path, opts);
    const data = await res.json().catch(() => ({ error: 'Invalid response' }));
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    return data;
  },

  get:    (path)       => api._req('GET',    path),
  post:   (path, body) => api._req('POST',   path, body),
  put:    (path, body) => api._req('PUT',    path, body),
  delete: (path)       => api._req('DELETE', path),

  // ── Auth ───────────────────────────────────────────────────
  auth: {
    register: (d)    => api.post('/auth/register', d),
    login:    (d)    => api.post('/auth/login',    d),
    profile:  (id)   => api.get(`/auth/users/${id}`),
    update:   (id,d) => api.put(`/auth/users/${id}`, d),
  },

  // ── Jobs ───────────────────────────────────────────────────
  jobs: {
    all:    (q={}) => api.get('/jobs?' + new URLSearchParams(q)),
    my:     ()     => api.get('/jobs/my'),
    get:    (id)   => api.get(`/jobs/${id}`),
    create: (d)    => api.post('/jobs', d),
    update: (id,d) => api.put(`/jobs/${id}`, d),
    delete: (id)   => api.delete(`/jobs/${id}`),
    skills: (id)   => api.get(`/jobs/${id}/skills`),
  },

  // ── Freelancers ────────────────────────────────────────────
  freelancers: {
    all:          (q={}) => api.get('/freelancers?' + new URLSearchParams(q)),
    get:          (id)   => api.get(`/freelancers/${id}`),
    me:           ()     => api.get('/freelancers/me'),
    skills:       (id)   => api.get(`/freelancers/${id}/skills`),
    updateSkills: (id,s) => api.put(`/freelancers/${id}/skills`, { skills: s }),
    ratings:      (id)   => api.get(`/freelancers/${id}/ratings`),
  },

  // ── Applications ──────────────────────────────────────────
  applications: {
    apply:     (job_id)      => api.post('/applications', { job_id }),
    mine:      ()            => api.get('/applications/my'),
    forJob:    (job_id)      => api.get(`/applications/job/${job_id}`),
    setStatus: (id, status)  => api.put(`/applications/${id}/status`, { status }),
  },

  // ── Payments ──────────────────────────────────────────────
  payments: {
    create: (d)    => api.post('/payments', d),
    get:    (id)   => api.get(`/payments/${id}`),
    my:     ()     => api.get('/payments/my'),
    status: (id,s) => api.put(`/payments/${id}/status`, { p_status: s }),
  },

  // ── Ratings ───────────────────────────────────────────────
  ratings: {
    create:        (d)  => api.post('/ratings', d),
    forFreelancer: (id) => api.get(`/ratings/freelancer/${id}`),
  },

  // ── Admin ─────────────────────────────────────────────────
  admin: {
    users:     ()    => api.get('/admin/users'),
    deleteUser:(id)  => api.delete(`/admin/users/${id}`),
    jobs:      ()    => api.get('/admin/jobs'),
    payments:  ()    => api.get('/admin/payments'),
    analytics: ()    => api.get('/analytics'),
  },

  // ── AI — LOCAL Qwen2.5:7b via Ollama ──────────────────────
  // Uses SSE (Server-Sent Events) for streaming tokens.
  // Returns an EventTarget-like object for attaching handlers.
  ai: {
    /**
     * Stream a chat message.
     * @param {string} message
     * @param {Array}  history  [{role,content}, ...]
     * @param {object} handlers { onToken, onResponse, onError, onDone }
     * @returns AbortController — call .abort() to cancel
     */
    chat(message, history = [], handlers = {}) {
      const ac = new AbortController();
      const token = api._token();

      fetch(API_BASE + '/chat', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body:    JSON.stringify({ message, history }),
        signal:  ac.signal,
      }).then(async (res) => {
        if (!res.ok) {
          const err = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
          handlers.onError?.(new Error(err.error || 'Chat request failed'));
          return;
        }

        const reader  = res.body.getReader();
        const decoder = new TextDecoder();
        let   buf     = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buf += decoder.decode(value, { stream: true });
          const lines = buf.split('\n');
          buf = lines.pop(); // keep incomplete line

          let   eventType = null;
          let   dataLine  = null;

          for (const line of lines) {
            if (line.startsWith('event: ')) {
              eventType = line.slice(7).trim();
            } else if (line.startsWith('data: ')) {
              dataLine = line.slice(6).trim();
              // Process the event when we have both type + data
              if (eventType && dataLine) {
                try {
                  const payload = JSON.parse(dataLine);
                  if      (eventType === 'start')    handlers.onStart?.(payload);
                  else if (eventType === 'token')    handlers.onToken?.(payload.token || '');
                  else if (eventType === 'response') handlers.onResponse?.(payload);
                  else if (eventType === 'error')    handlers.onError?.(new Error(payload.error));
                  else if (eventType === 'done')     handlers.onDone?.();
                } catch { /* malformed line — skip */ }
                eventType = null;
                dataLine  = null;
              }
            }
          }
        }
      }).catch((err) => {
        if (err.name !== 'AbortError') handlers.onError?.(err);
      });

      return ac;
    },

    /**
     * Non-streaming deep analysis (returns full JSON).
     */
    analyze: () => api.get('/ai/analyze'),

    /**
     * Ollama health check.
     */
    status: () => api.get('/ai/status'),
  },
};

window.api = api;
