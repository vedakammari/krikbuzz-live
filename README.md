# Krikbuzz Live — Backend API

Real-time cricket score updates backend built with **Node.js, Express, WebSockets (`ws`), JWT, and bcryptjs**.

## Live Deployment
- **Base URL:** `https://krikbuzz-live-qjgb.onrender.com`
- **Health Check:** `GET /health`
- **Matches API:** `GET /api/matches`

## Features
- User authentication (`/api/auth/signup`, `/api/auth/login`) with hashed passwords and JWT
- Live match data & ball-by-ball updates via REST API (`/api/matches`, `/api/matches/:id`)
- Real-time ball simulation every 3 seconds over WebSockets (`/ws/matches/:id?token=YOUR_JWT`)

## Tech Stack
- Node.js & Express
- WebSockets (`ws`)
- JSON Web Tokens (`jsonwebtoken`) & `bcryptjs`
- CORS

## Local Setup
```bash
npm install
node server.js
```
Server runs on `http://localhost:3000` (or `PORT` environment variable).
