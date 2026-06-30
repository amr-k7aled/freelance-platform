// ============================================================
// AI SERVICE — Qwen2.5:7b via Ollama (LOCAL ONLY)
// ✅ No external AI API. No Anthropic. No Claude.
// ✅ DB data is sanitized before reaching the model.
// ✅ Streaming, retry, debounce, TTL cache.
// ============================================================
'use strict';

const http  = require('http');
const https = require('https');
const db    = require('../config/db');

const OLLAMA_URL   = process.env.OLLAMA_URL   || 'http://localhost:11434';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'qwen2.5:7b';
const TIMEOUT_MS   = parseInt(process.env.OLLAMA_TIMEOUT_MS || '120000');
const CACHE_TTL    = parseInt(process.env.AI_CACHE_TTL_MS   || '30000');

// ─── SCHEMA MAP (sanitized — no passwords, no raw SQL) ──────
const SCHEMA_MAP = {
  tables: {
    users:              ['user_id','first_name','last_name','email','nationality','username','role','created_at'],
    clients:            ['client_id','user_id'],
    freelancers:        ['freelancer_id','user_id','experience'],
    jobs:               ['job_id','client_id','job_title','description','status','deadline','budget','created_at'],
    job_required_skills:['required_skill','job_id'],
    freelancer_skills:  ['skill','freelancer_id'],
    applications:       ['application_id','client_id','freelancer_id','job_id','pay_id','status','created_at'],
    pay_maint:          ['pay_id','p_time','p_status','pay_method','amount','comm_amount'],
    ratings:            ['rating_id','client_id','freelancer_id','comment','rating_date','stars'],
  },
  relationships: [
    'users → clients (1:1)',
    'users → freelancers (1:1)',
    'clients → jobs (1:N)',
    'jobs → job_required_skills (1:N)',
    'freelancers → freelancer_skills (1:N)',
    'applications links clients + freelancers + jobs + pay_maint',
    'ratings links clients + freelancers',
  ],
};

// ─── ANALYTICS CACHE (TTL) ──────────────────────────────────
let _analyticsCache = null;
let _analyticsCacheAt = 0;

async function fetchAnalyticsContext() {
  const now = Date.now();
  if (_analyticsCache && (now - _analyticsCacheAt) < CACHE_TTL) {
    return _analyticsCache;
  }

  const [[counts]] = await db.query(`
    SELECT
      (SELECT COUNT(*) FROM users WHERE role='client')      AS total_clients,
      (SELECT COUNT(*) FROM users WHERE role='freelancer')  AS total_freelancers,
      (SELECT COUNT(*) FROM users)                          AS total_users,
      (SELECT COUNT(*) FROM jobs)                           AS total_jobs,
      (SELECT COUNT(*) FROM jobs WHERE status='open')       AS open_jobs,
      (SELECT COUNT(*) FROM jobs WHERE status='in_progress')AS inprogress_jobs,
      (SELECT COUNT(*) FROM jobs WHERE status='completed')  AS completed_jobs,
      (SELECT COUNT(*) FROM jobs WHERE status='cancelled')  AS cancelled_jobs,
      (SELECT COUNT(*) FROM applications)                   AS total_applications,
      (SELECT COUNT(*) FROM applications WHERE status='pending')  AS pending_apps,
      (SELECT COUNT(*) FROM applications WHERE status='accepted') AS accepted_apps,
      (SELECT COUNT(*) FROM applications WHERE status='rejected') AS rejected_apps,
      (SELECT COALESCE(SUM(amount),0) FROM pay_maint WHERE p_status='completed')     AS total_revenue,
      (SELECT COALESCE(SUM(comm_amount),0) FROM pay_maint WHERE p_status='completed') AS total_commission,
      (SELECT COUNT(*) FROM pay_maint WHERE p_status='completed') AS total_payments,
      (SELECT COUNT(*) FROM ratings)                        AS total_ratings,
      (SELECT COALESCE(AVG(stars),0) FROM ratings)          AS avg_rating
  `);

  const [topSkills] = await db.query(
    `SELECT skill, COUNT(*) AS count FROM freelancer_skills GROUP BY skill ORDER BY count DESC LIMIT 8`
  );

  const [topFreelancers] = await db.query(
    `SELECT u.username, AVG(r.stars) AS avg_stars, COUNT(r.rating_id) AS num_ratings
     FROM ratings r JOIN freelancers f ON r.freelancer_id=f.freelancer_id
     JOIN users u ON f.user_id=u.user_id
     GROUP BY f.freelancer_id ORDER BY avg_stars DESC LIMIT 5`
  );

  const [jobsByStatus] = await db.query(
    `SELECT status, COUNT(*) AS count FROM jobs GROUP BY status`
  );

  const [monthlyRevenue] = await db.query(
    `SELECT DATE_FORMAT(p_time,'%Y-%m') AS month,
            SUM(amount) AS revenue,
            SUM(comm_amount) AS commission,
            COUNT(*) AS transactions
     FROM pay_maint WHERE p_status='completed'
     GROUP BY month ORDER BY month DESC LIMIT 6`
  );

  const [appsByStatus] = await db.query(
    `SELECT status, COUNT(*) AS count FROM applications GROUP BY status`
  );

  const data = {
    counts: {
      total_users:       Number(counts.total_users),
      total_clients:     Number(counts.total_clients),
      total_freelancers: Number(counts.total_freelancers),
      total_jobs:        Number(counts.total_jobs),
      open_jobs:         Number(counts.open_jobs),
      inprogress_jobs:   Number(counts.inprogress_jobs),
      completed_jobs:    Number(counts.completed_jobs),
      cancelled_jobs:    Number(counts.cancelled_jobs),
      total_applications:Number(counts.total_applications),
      pending_apps:      Number(counts.pending_apps),
      accepted_apps:     Number(counts.accepted_apps),
      rejected_apps:     Number(counts.rejected_apps),
      total_revenue:     parseFloat(counts.total_revenue).toFixed(2),
      total_commission:  parseFloat(counts.total_commission).toFixed(2),
      total_payments:    Number(counts.total_payments),
      total_ratings:     Number(counts.total_ratings),
      avg_rating:        parseFloat(counts.avg_rating).toFixed(2),
    },
    topSkills:      topSkills.map(s => ({ skill: s.skill, count: Number(s.count) })),
    topFreelancers: topFreelancers.map(f => ({ username: f.username, avg_stars: parseFloat(f.avg_stars).toFixed(1), num_ratings: Number(f.num_ratings) })),
    jobsByStatus:   jobsByStatus.map(j => ({ status: j.status, count: Number(j.count) })),
    appsByStatus:   appsByStatus.map(a => ({ status: a.status, count: Number(a.count) })),
    monthlyRevenue: monthlyRevenue.map(m => ({ month: m.month, revenue: parseFloat(m.revenue).toFixed(2), commission: parseFloat(m.commission).toFixed(2), transactions: Number(m.transactions) })),
  };

  _analyticsCache    = data;
  _analyticsCacheAt  = now;
  return data;
}

// Expose cache invalidation for when data changes
function invalidateAnalyticsCache() {
  _analyticsCache   = null;
  _analyticsCacheAt = 0;
}

// ─── PROMPT BUILDER ─────────────────────────────────────────
function buildPrompt(analyticsData, question, history = []) {
  const c = analyticsData.counts;

  const historyText = history.slice(-4).map(h =>
    `${h.role === 'user' ? 'Admin' : 'AI'}: ${h.content}`
  ).join('\n');

  return `You are an expert AI Data Analyst for a Freelance Marketplace platform. You ONLY answer admin questions based on the provided platform data. You do NOT access any database directly.

=== PLATFORM SCHEMA ===
${JSON.stringify(SCHEMA_MAP, null, 2)}

=== LIVE PLATFORM DATA ===
Users: ${c.total_users} total (${c.total_clients} clients, ${c.total_freelancers} freelancers)
Jobs: ${c.total_jobs} total | Open: ${c.open_jobs} | In Progress: ${c.inprogress_jobs} | Completed: ${c.completed_jobs} | Cancelled: ${c.cancelled_jobs}
Applications: ${c.total_applications} total | Pending: ${c.pending_apps} | Accepted: ${c.accepted_apps} | Rejected: ${c.rejected_apps}
Revenue: $${c.total_revenue} | Commission: $${c.total_commission} | Payments: ${c.total_payments}
Ratings: ${c.total_ratings} total | Avg Stars: ${c.avg_rating}/5

Top Skills (by freelancer count): ${analyticsData.topSkills.map(s => `${s.skill}(${s.count})`).join(', ')}
Top Freelancers by Rating: ${analyticsData.topFreelancers.map(f => `${f.username}(${f.avg_stars}★, ${f.num_ratings} reviews)`).join(', ')}
Jobs by Status: ${analyticsData.jobsByStatus.map(j => `${j.status}=${j.count}`).join(', ')}
Monthly Revenue (last 6 months): ${analyticsData.monthlyRevenue.map(m => `${m.month}=$${m.revenue}`).join(', ')}

=== CONVERSATION HISTORY ===
${historyText || 'None'}

=== ADMIN QUESTION ===
${question}

=== STRICT INSTRUCTIONS ===
You MUST respond with ONLY valid JSON. No markdown. No explanation outside JSON. No code blocks.
The JSON must have EXACTLY these keys:

{
  "summary": "direct answer to the admin question in 1-2 sentences",
  "insights": ["insight 1 based on data", "insight 2", "insight 3"],
  "anomalies": ["any data anomaly or concern detected, or empty array if none"],
  "recommendations": ["actionable recommendation 1", "recommendation 2"],
  "charts": [
    {
      "type": "bar or line or pie or area",
      "title": "chart title",
      "labels": ["label1", "label2"],
      "data": [10, 20]
    }
  ]
}

Rules:
- All arrays must have at least 1 item
- charts array should have 1-2 relevant charts based on the question
- Use ONLY data provided above — do not invent numbers
- Return ONLY the JSON object, nothing else`;
}

// ─── JSON EXTRACTOR & VALIDATOR ─────────────────────────────
function extractJSON(text) {
  // Strip markdown fences
  let clean = text
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();

  // Try direct parse first
  try { return JSON.parse(clean); } catch {}

  // Find first { ... } block
  const start = clean.indexOf('{');
  const end   = clean.lastIndexOf('}');
  if (start !== -1 && end > start) {
    try { return JSON.parse(clean.slice(start, end + 1)); } catch {}
  }

  return null;
}

function validateShape(obj) {
  if (!obj || typeof obj !== 'object') return false;
  const required = ['summary', 'insights', 'anomalies', 'recommendations', 'charts'];
  return required.every(k => k in obj);
}

function normalizeResponse(obj) {
  return {
    summary:         String(obj.summary || ''),
    insights:        Array.isArray(obj.insights)         ? obj.insights.map(String)         : [],
    anomalies:       Array.isArray(obj.anomalies)        ? obj.anomalies.map(String)        : [],
    recommendations: Array.isArray(obj.recommendations)  ? obj.recommendations.map(String)  : [],
    charts:          Array.isArray(obj.charts)           ? obj.charts.map(c => ({
      type:   String(c.type   || 'bar'),
      title:  String(c.title  || ''),
      labels: Array.isArray(c.labels) ? c.labels.map(String) : [],
      data:   Array.isArray(c.data)   ? c.data.map(Number)   : [],
    })) : [],
  };
}

// ─── DEBOUNCE (per user_id) ──────────────────────────────────
const _lastCallMap = new Map();
const DEBOUNCE_MS  = 2000;

function isDebounced(userId) {
  const last = _lastCallMap.get(userId) || 0;
  if (Date.now() - last < DEBOUNCE_MS) return true;
  _lastCallMap.set(userId, Date.now());
  return false;
}

// ─── OLLAMA HTTP CALL (streaming) ───────────────────────────
// Calls Ollama, streams raw text tokens via onChunk callback.
// Returns the full accumulated text when done.
function callOllamaStream(prompt, onChunk, signal) {
  return new Promise((resolve, reject) => {
    const url     = new URL('/api/generate', OLLAMA_URL);
    const isHttps = url.protocol === 'https:';
    const lib     = isHttps ? https : http;

    const body = JSON.stringify({
      model:  OLLAMA_MODEL,
      prompt,
      stream: true,
      options: {
        temperature:  0.4,
        num_predict:  1024,
        top_p:        0.9,
        repeat_penalty: 1.1,
      },
    });

    const options = {
      hostname: url.hostname,
      port:     url.port || (isHttps ? 443 : 80),
      path:     url.pathname,
      method:   'POST',
      headers:  { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) },
    };

    const timer = setTimeout(() => {
      req.destroy(new Error(`Ollama timeout after ${TIMEOUT_MS}ms`));
    }, TIMEOUT_MS);

    const req = lib.request(options, (res) => {
      if (res.statusCode !== 200) {
        clearTimeout(timer);
        let errBody = '';
        res.on('data', d => errBody += d);
        res.on('end',  () => reject(new Error(`Ollama HTTP ${res.statusCode}: ${errBody.slice(0,200)}`)));
        return;
      }

      let accumulated = '';
      let buffer      = '';

      res.on('data', (chunk) => {
        if (signal?.aborted) { req.destroy(); return; }
        buffer += chunk.toString();
        const lines = buffer.split('\n');
        buffer = lines.pop(); // keep incomplete line

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;
          try {
            const parsed = JSON.parse(trimmed);
            if (parsed.error) { clearTimeout(timer); reject(new Error(parsed.error)); return; }
            const token = parsed.response || '';
            accumulated += token;
            if (onChunk && token) onChunk(token);
            if (parsed.done) {
              clearTimeout(timer);
              resolve(accumulated);
            }
          } catch {
            // partial JSON line — wait for more
          }
        }
      });

      res.on('end',   () => { clearTimeout(timer); resolve(accumulated); });
      res.on('error', (e) => { clearTimeout(timer); reject(e); });
    });

    req.on('error', (e) => { clearTimeout(timer); reject(e); });
    req.write(body);
    req.end();
  });
}

// ─── MAIN: STREAM CHAT (SSE) ────────────────────────────────
// Used by the SSE endpoint. Streams tokens + sends final JSON event.
async function streamChat({ userId, question, history }, sseWrite, signal) {
  if (isDebounced(userId)) {
    sseWrite('event: error\ndata: ' + JSON.stringify({ error: 'Please wait a moment before sending another message.' }) + '\n\n');
    return;
  }

  // Fetch sanitized analytics (cached)
  let analyticsData;
  try {
    analyticsData = await fetchAnalyticsContext();
  } catch (e) {
    sseWrite('event: error\ndata: ' + JSON.stringify({ error: 'Failed to load platform data: ' + e.message }) + '\n\n');
    return;
  }

  const prompt = buildPrompt(analyticsData, question, history);

  // Accumulate full response while streaming tokens
  let accumulated = '';
  let tokenBuffer  = '';
  let bufFlushTimer;

  const onChunk = (token) => {
    accumulated += token;
    tokenBuffer  += token;

    // Flush token buffer every ~50ms for smooth UX
    clearTimeout(bufFlushTimer);
    bufFlushTimer = setTimeout(() => {
      if (tokenBuffer) {
        sseWrite('event: token\ndata: ' + JSON.stringify({ token: tokenBuffer }) + '\n\n');
        tokenBuffer = '';
      }
    }, 50);
  };

  // FIX #12: clean 2-attempt retry — first attempt uses full streaming,
  // retry uses a stricter prompt without streaming (faster recovery)
  const MAX_ATTEMPTS = 2;
  let parsed = null;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      if (attempt === 1) {
        accumulated = await callOllamaStream(prompt, onChunk, signal);
      } else {
        // Retry: stricter JSON-only prompt, no token streaming (UX already started)
        const retryPrompt = prompt +
          '\n\nCRITICAL: Your previous response was not valid JSON. ' +
          'Return ONLY the raw JSON object. No explanation. No markdown. No code fences.';
        accumulated = await callOllamaStream(retryPrompt, () => {}, signal);
      }
    } catch (e) {
      if (attempt === MAX_ATTEMPTS) {
        sseWrite('event: error\ndata: ' + JSON.stringify({ error: 'Ollama error: ' + e.message }) + '\n\n');
        return;
      }
      continue;
    }

    parsed = extractJSON(accumulated);
    if (validateShape(parsed)) break;
    parsed = null; // invalid shape — retry
  }

  clearTimeout(bufFlushTimer);

  // Fallback if JSON never parsed
  if (!parsed) {
    parsed = {
      summary:         accumulated.slice(0, 300) || 'Unable to parse structured response.',
      insights:        ['AI response was not in the expected JSON format.'],
      anomalies:       [],
      recommendations: ['Try rephrasing your question for better results.'],
      charts:          [],
    };
  }

  const final = normalizeResponse(parsed);
  sseWrite('event: response\ndata: ' + JSON.stringify(final) + '\n\n');
  sseWrite('event: done\ndata: {}\n\n');
}

// ─── NON-STREAMING ANALYZE (for /ai/analyze endpoint) ───────
async function analyzeData() {
  const analyticsData = await fetchAnalyticsContext();
  const question = 'Perform a comprehensive analysis of the platform. Identify trends, anomalies, and top recommendations. Include 2 charts.';
  const prompt   = buildPrompt(analyticsData, question, []);

  let accumulated = '';
  try {
    accumulated = await callOllamaStream(prompt, () => {});
  } catch (e) {
    throw new Error('Ollama unavailable: ' + e.message);
  }

  let parsed = extractJSON(accumulated);
  if (!validateShape(parsed)) {
    // retry once
    const retryPrompt = prompt + '\n\nReturn ONLY valid JSON. No extra text.';
    accumulated = await callOllamaStream(retryPrompt, () => {});
    parsed = extractJSON(accumulated);
  }

  if (!validateShape(parsed)) {
    return {
      summary:         'Analysis complete. See platform data above.',
      insights:        analyticsData.topSkills.map(s => `${s.skill} is used by ${s.count} freelancers`),
      anomalies:       [],
      recommendations: ['Review job completion rates', 'Improve application acceptance flow'],
      charts:          [
        { type: 'bar',   title: 'Top Skills', labels: analyticsData.topSkills.map(s=>s.skill), data: analyticsData.topSkills.map(s=>s.count) },
        { type: 'pie',   title: 'Jobs by Status', labels: analyticsData.jobsByStatus.map(j=>j.status), data: analyticsData.jobsByStatus.map(j=>j.count) },
      ],
    };
  }

  return normalizeResponse(parsed);
}

// ─── PING OLLAMA ────────────────────────────────────────────
async function pingOllama() {
  return new Promise((resolve) => {
    const url  = new URL('/api/tags', OLLAMA_URL);
    const lib  = url.protocol === 'https:' ? https : http;
    const req  = lib.get({ hostname: url.hostname, port: url.port || 80, path: url.pathname }, (res) => {
      resolve({ online: res.statusCode === 200, status: res.statusCode });
    });
    req.setTimeout(3000, () => { req.destroy(); resolve({ online: false, status: 'timeout' }); });
    req.on('error', () => resolve({ online: false, status: 'connection_refused' }));
  });
}

module.exports = {
  streamChat,
  analyzeData,
  fetchAnalyticsContext,
  invalidateAnalyticsCache,
  pingOllama,
  OLLAMA_MODEL,
};
