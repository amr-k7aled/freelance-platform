# 🚀 FreelanceHub — Local AI-Powered Freelance Marketplace

**100% Local AI** — Qwen2.5:7b via Ollama. No external API. No Anthropic. No Cloud AI.

---

## 📋 Prerequisites

| Tool    | Version | Required for       |
|---------|---------|--------------------|
| Node.js | 18+     | Backend server     |
| MySQL   | 8+      | Database           |
| Ollama  | Latest  | Local AI model     |

---

## ⚡ Quick Start

### 1. Install Backend

```bash
cd freelance-platform/backend
npm install
```

### 2. Configure `.env`

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=YOUR_MYSQL_PASSWORD
DB_NAME=freelance_marketplace

JWT_SECRET=your_secret_key_here
JWT_EXPIRES_IN=7d

OLLAMA_URL=http://localhost:11434
OLLAMA_MODEL=qwen2.5:7b
OLLAMA_TIMEOUT_MS=120000
AI_CACHE_TTL_MS=30000

PORT=3000
FRONTEND_URL=http://localhost:3000
```

### 3. Setup Database

```bash
mysql -u root -p < database/schema.sql
cd backend && node scripts/seed.js
```

### 4. Setup Local AI (Ollama)

```bash
# Install Ollama
curl -fsSL https://ollama.com/install.sh | sh

# Pull Qwen2.5:7b (downloads ~4.7GB)
ollama pull qwen2.5:7b

# Start Ollama server (keep running in background)
ollama serve
```

### 5. Run the App

```bash
cd backend
npm run dev
```

Open: **http://localhost:3000**

---

## 🔑 Demo Credentials

| Role       | Email                          | Password |
|------------|-------------------------------|----------|
| Admin      | admin@freelancemarket.com      | password |
| Client     | ahmed.hassan@client.com        | password |
| Freelancer | mohamed.youssef@free.com       | password |

---

## 🤖 AI Architecture

```
Admin Browser
     │
     │  SSE stream (real-time tokens)
     ▼
Express Backend  ──── sanitized JSON ────►  ai.service.js
     │                                           │
     │  DB query (stats only, no raw data)       │  HTTP POST /api/generate
     ▼                                           ▼
  MySQL                                    Ollama :11434
  (analytics cached 30s)                   qwen2.5:7b (LOCAL)
```

**Rules enforced:**
- ❌ AI never touches the database directly
- ✅ Backend fetches & sanitizes analytics data
- ✅ AI receives only structured JSON context
- ✅ Streaming SSE — tokens appear in real time
- ✅ Auto-retry on malformed JSON output (up to 2 retries)
- ✅ Debounce (2s) prevents spam requests
- ✅ Analytics cache (30s TTL) reduces DB load

---

## 📁 Project Structure

```
freelance-platform/
├── backend/
│   ├── config/db.js
│   ├── services/
│   │   └── ai.service.js       ← Ollama HTTP client, streaming, cache
│   ├── controllers/
│   │   ├── aiController.js     ← SSE streaming endpoint
│   │   ├── authController.js
│   │   ├── jobController.js
│   │   ├── freelancerController.js
│   │   ├── applicationController.js
│   │   ├── paymentController.js
│   │   ├── ratingController.js
│   │   └── adminController.js
│   ├── middleware/
│   │   ├── auth.js             ← JWT + roleGuard
│   │   └── errorHandler.js
│   ├── routes/
│   │   ├── api.js              ← All routes incl. /chat /ai/analyze /ai/status
│   │   ├── auth.js
│   │   ├── jobs.js
│   │   └── freelancers.js
│   ├── scripts/seed.js
│   ├── .env
│   └── server.js
├── frontend/
│   ├── css/main.css
│   ├── js/
│   │   ├── api.js              ← SSE streaming client
│   │   ├── echarts-renderer.js ← ECharts rendering for AI charts
│   │   ├── i18n.js             ← EN + AR translations
│   │   └── app.js              ← Full SPA logic
│   └── index.html              ← ECharts CDN + all pages
└── database/
    ├── schema.sql
    └── seed.sql
```

---

## 🌐 API Endpoints

### AI (Admin only — Local Qwen2.5:7b)

```
POST /api/chat         Streaming SSE chat (real-time tokens)
GET  /api/ai/analyze   Non-streaming full analysis + ECharts data
GET  /api/ai/status    Ollama health check
```

### Auth
```
POST /api/auth/register
POST /api/auth/login
GET  /api/auth/users/:id
PUT  /api/auth/users/:id
```

### Jobs
```
GET    /api/jobs          Browse (search + filter)
GET    /api/jobs/my       Client's own jobs
POST   /api/jobs          Create (client)
PUT    /api/jobs/:id      Update
DELETE /api/jobs/:id      Delete
```

### Freelancers, Applications, Payments, Ratings
```
GET/PUT /api/freelancers/:id/skills
POST    /api/applications
PUT     /api/applications/:id/status
POST    /api/payments
POST    /api/ratings
GET     /api/analytics
```

---

## ❗ Common Errors & Fixes

| Error | Fix |
|-------|-----|
| `ECONNREFUSED 11434` | Run `ollama serve` |
| `model not found` | Run `ollama pull qwen2.5:7b` |
| `AI timeout` | Increase `OLLAMA_TIMEOUT_MS` in `.env` |
| `ECONNREFUSED 3306` | Start MySQL: `sudo service mysql start` |
| `ER_ACCESS_DENIED` | Check `DB_PASSWORD` in `.env` |
| `JsonWebTokenError` | Check `JWT_SECRET` is set |
| `Port 3000 in use` | Change `PORT` or kill: `lsof -ti:3000 \| xargs kill` |
| AI returns bad JSON | Automatic retry (2x) handles this |
| `debounce` error in chat | Wait 2 seconds before next message |

---

## 🎨 Features

- 🌙 Dark / ☀️ Light mode toggle
- 🌍 Arabic RTL + English LTR language switcher
- 📊 ECharts animated charts (AI-generated)
- 📡 SSE real-time token streaming
- 🔒 JWT + Role-based access control
- 💾 Analytics cache (30s TTL)
- 🛡️ Input sanitization before AI
