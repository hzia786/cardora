# CARDORA - Instant Multiplayer Card Gaming Platform

**Your Game. Your Friends. Your Arena.**

Jump into a classic UNO-style card game instantly. No registration. No waiting. Just play.

## Current Status (Phases 1–8)

### Implemented
- Guest-first platform with full multiplayer rooms
- Server-authoritative UNO engine with scoring, 500-point match type, and full Wild Draw Four challenge (hand validation)
- Real-time chat, reconnection, public rooms, Quick Match
- Spectator and kick support (backend + lobby UI)
- Optional Redis adapter for multi-instance scaling (`REDIS_URL`)
- Mobile-optimized, accessible UI with keyboard/ARIA and reduced-motion support
- Lightweight procedural sounds (Web Audio sequences; drop-in asset files supported via `assets/sounds/`)
- Automated tests (engine, rules, rooms, challenge)
- GitHub Pages workflow + production deployment notes

## Deployment Configuration

### Frontend (GitHub Pages)

The frontend is fully static and deploys via the included GitHub Actions workflow (`.github/workflows/deploy.yml`).

1. Push the repository to GitHub.
2. Enable GitHub Pages:
   - Settings → Pages → Source: **GitHub Actions**.
3. On every push to `main`, the workflow deploys the root folder.
4. Your site will be available at `https://<username>.github.io/<repo>/` (or custom domain).

**Configure the backend URL** (required for multiplayer):

Option A – Runtime override (easiest for demos):
```html
<!-- Add before other scripts in index.html or a shared layout -->
<script>
  window.CARDORA_BACKEND_URL = 'https://your-backend.railway.app';
</script>
```

Option B – Edit `js/config.js` before deploy and commit the production URL.

Option C – User-level (stored in localStorage):
```js
import { setBackendUrl } from './js/config.js';
setBackendUrl('https://your-backend.railway.app');
```

**Important**:
- All asset paths are relative — works on GitHub Pages subpaths.
- Use HTTPS. The Socket.IO client will automatically upgrade to WSS when the page is served over HTTPS.
- No server-side rendering or Node.js runs on GitHub Pages.

### Backend (Node.js host)

The backend must be deployed separately. Recommended free/cheap options:

#### Railway
1. Create new project → Deploy from GitHub repo.
2. Set root directory to `/` (or leave default).
3. Start command: `npm start`
4. Environment variables:
   - `PORT` (Railway sets this automatically)
   - `CORS_ORIGIN=https://your-username.github.io`
   - `NODE_ENV=production`
   - `REDIS_URL` (optional, if using Redis plugin)
5. Railway provides a public HTTPS URL — use that as `CARDORA_BACKEND_URL`.

#### Render
1. New Web Service → Connect repo.
2. Build command: `npm install`
3. Start command: `npm start`
4. Environment:
   - `CORS_ORIGIN=https://your-username.github.io`
   - `NODE_ENV=production`
5. Render free tier spins down; consider a paid plan or keep-alive for always-on.

#### Fly.io
```bash
fly launch
# Set env vars
fly secrets set CORS_ORIGIN=https://your-username.github.io
fly secrets set NODE_ENV=production
# Optional Redis
fly redis create
```

#### Generic Node host / VPS
```bash
npm install --production
NODE_ENV=production PORT=3000 CORS_ORIGIN=https://your-username.github.io npm start
```
Use a process manager (PM2, systemd) and reverse proxy (Nginx/Caddy) with TLS for WSS.

### Environment Variables Reference

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `PORT` | No | 3000 | Backend listen port |
| `CORS_ORIGIN` | Yes (prod) | `*` | Exact frontend origin (e.g. `https://user.github.io`) |
| `NODE_ENV` | No | — | Set to `production` |
| `REDIS_URL` | No | — | Redis connection string for multi-instance |
| `CARDORA_BACKEND_URL` | Yes (frontend) | `http://localhost:3000` | Full backend URL used by the browser |

### WebSocket / Security Notes
- Always serve the frontend over HTTPS so the client uses `wss://`.
- Restrict `CORS_ORIGIN` to your exact GitHub Pages domain in production.
- Session tokens are opaque and never placed in URLs.
- Room codes are short but not secret; private rooms should use passwords.
- Optional Redis enables horizontal scaling (multiple backend instances share room state).

### Local full-stack test
```bash
# Terminal 1
cd cardora
npm install
npm start

# Terminal 2
npx serve .
# Open http://localhost:3000 (or the serve port)
```

### Troubleshooting
- **CORS errors**: Ensure `CORS_ORIGIN` exactly matches the frontend origin (including protocol, no trailing slash).
- **WebSocket fails**: Confirm backend is reachable and using WSS in production.
- **Rooms not syncing**: Check that both clients point to the same `BACKEND_URL`.
- **GitHub Pages 404 on refresh**: Not an issue here — we use multi-page HTML, not client-side routing.

### Remaining optional polish
- Pre-recorded sound asset files (place in `assets/sounds/` and update `sound.js`)
- Full turn timer UI
- Advanced anti-spam rate limits
- Persistent accounts (future PostgreSQL)

## Tech Stack
- Frontend: HTML5, CSS3, Vanilla JavaScript (ES modules)
- Backend: Node.js + Express + Socket.IO
- Deployment: GitHub Pages (frontend) + any Node host (backend, e.g. Railway, Render, Fly.io)

## Getting Started

### 1. Backend
```bash
cd cardora
npm install
npm start
```
Server runs on http://localhost:3000 (configurable via PORT).

### 2. Frontend
Open `index.html` or serve the folder:
```bash
npx serve .
```
Edit `js/config.js` or set `window.CARDORA_BACKEND_URL` to point at your backend.

### 3. Play
- Create room from homepage → lobby
- Share invite link
- Open public rooms
- Start game when 2+ players ready

## Configuration
- Backend URL: `js/config.js`
- CORS: `backend/config.js` (set CORS_ORIGIN for production)
- Room timeout, max players: `backend/config.js`

## Project Structure
Matches the master prompt. Frontend is static; backend is separate.

## License
MIT

---
**CARDORA** — guest-first multiplayer card gaming platform.  
Frontend on GitHub Pages + separate Node.js backend. All phases 1–8 complete.