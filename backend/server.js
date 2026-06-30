require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const path    = require('path');

const authRoutes   = require('./routes/auth');
const apiRoutes    = require('./routes/api');
const jobRoutes    = require('./routes/jobs');
const flRoutes     = require('./routes/freelancers');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// ── Middleware ────────────────────────────────────────────────
app.use(cors({
  origin: function (origin, callback) {
    // Allow same-origin + configured FRONTEND_URL
    const allowed = [
      process.env.FRONTEND_URL || 'http://localhost:3000',
      'http://localhost:3000',
      'http://127.0.0.1:3000',
    ];
    if (!origin || allowed.includes(origin)) callback(null, true);
    else callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
}));
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

// ── Static frontend ──────────────────────────────────────────
app.use(express.static(path.join(__dirname, '../frontend')));

// ── API Routes (BEFORE wildcard) ────────────────────────────
app.use('/api/auth',        authRoutes);
app.use('/api/jobs',        jobRoutes);
app.use('/api/freelancers', flRoutes);
app.use('/api',             apiRoutes);

// FIX #3: Health check BEFORE the wildcard SPA handler
app.get('/api/health', (req, res) =>
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
);

// ── SPA fallback — FIX #3: proper 404 for unknown /api routes ─
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) {
    // Unknown API route → 404 JSON (don't hang the request)
    return res.status(404).json({ error: `Route ${req.method} ${req.path} not found` });
  }
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// ── Error handler (must be last) ────────────────────────────
app.use(errorHandler);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () =>
  console.log(`🚀 Server running → http://localhost:${PORT}`)
);

module.exports = app;
