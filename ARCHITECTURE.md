# Architecture — Krikbuzz Live

## High-Level Flow
`Client (index.html)` <-- HTTP REST & WebSocket --> `Node.js / Express Server (Render)`

## Components
- **Backend (`server.js`):** Serves REST endpoints (`/health`, `/api/auth/signup`, `/api/auth/login`, `/api/matches`, `/api/matches/:id`) and upgrades authenticated WebSocket connections (`/ws/matches/:id?token=JWT`) to broadcast live ball events every 3 seconds.
- **Auth:** Passwords hashed with `bcryptjs`; stateless session tokens issued with `jsonwebtoken`.
- **Frontend (`index.html`):** Fetches initial match state via REST, obtains a JWT, and streams live ball-by-ball updates over WebSockets.

## Data Model (In-Memory)
- **Users:** `{ id, name, email, passwordHash }`
- **Matches:** `{ id, title, score: { runs, wickets, overs }, balls: [{ over, runs, wicket, commentary }] }`

## Trade-offs & Next Steps
- In-memory storage was used for fast prototyping and zero-config deployment; next step is moving to PostgreSQL/MongoDB and adding Redis pub/sub for horizontal WebSocket scaling.
