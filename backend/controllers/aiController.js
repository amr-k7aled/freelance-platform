// ============================================================
// AI CONTROLLER — Qwen2.5:7b via Ollama (LOCAL)
// ✅ No Anthropic. No Claude. No external AI API.
// ✅ Admin-only. JWT + role guard enforced in router.
// ✅ SSE streaming for real-time token delivery.
// ============================================================
'use strict';

const aiService = require('../services/ai.service');

// ─── SSE HEADERS ────────────────────────────────────────────
function setupSSE(res) {
  res.setHeader('Content-Type',  'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection',    'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no'); // nginx: disable buffering
  res.flushHeaders();
}

// ─── POST /api/chat  (SSE streaming) ────────────────────────
const chat = async (req, res) => {
  const { message, history } = req.body;

  if (!message || typeof message !== 'string' || !message.trim()) {
    return res.status(400).json({ error: 'message is required' });
  }
  if (message.length > 1000) {
    return res.status(400).json({ error: 'message too long (max 1000 chars)' });
  }

  setupSSE(res);

  // Abort signal: clean up if client disconnects
  const ac = new AbortController();
  req.on('close', () => ac.abort());

  const sseWrite = (chunk) => {
    if (!res.writableEnded) res.write(chunk);
  };

  // Send heartbeat so client knows streaming started
  sseWrite('event: start\ndata: {"model":"' + aiService.OLLAMA_MODEL + '"}\n\n');

  try {
    await aiService.streamChat(
      {
        userId:   req.user.user_id,
        question: message.trim(),
        history:  Array.isArray(history) ? history.slice(-6) : [],
      },
      sseWrite,
      ac.signal
    );
  } catch (err) {
    sseWrite('event: error\ndata: ' + JSON.stringify({ error: err.message }) + '\n\n');
  }

  if (!res.writableEnded) res.end();
};

// ─── GET /api/ai/analyze  (non-streaming, returns JSON) ─────
const analyzeData = async (req, res, next) => {
  try {
    const result = await aiService.analyzeData();
    res.json(result);
  } catch (err) {
    // If Ollama is offline, return graceful fallback
    if (err.message.includes('unavailable') || err.message.includes('ECONNREFUSED')) {
      return res.status(503).json({
        error:   'AI service offline',
        message: 'Ollama is not running. Start it with: ollama serve',
        fallback: true,
      });
    }
    next(err);
  }
};

// ─── GET /api/ai/status  (Ollama health check) ───────────────
const statusCheck = async (req, res) => {
  try {
    const ping = await aiService.pingOllama();
    res.json({
      ollama_online: ping.online,
      model:         aiService.OLLAMA_MODEL,
      status:        ping.status,
      message:       ping.online
        ? `Ollama is running. Model: ${aiService.OLLAMA_MODEL}`
        : 'Ollama is offline. Run: ollama serve && ollama pull qwen2.5:7b',
    });
  } catch (err) {
    res.json({ ollama_online: false, error: err.message });
  }
};

module.exports = { chat, analyzeData, statusCheck };
