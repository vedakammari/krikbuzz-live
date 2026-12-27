const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const cors = require('cors');
const url = require('url');

const app = express();
app.use(cors());
app.use(express.json());

const JWT_SECRET = process.env.JWT_SECRET || 'krikbuzz_super_secret_2026';
const PORT = process.env.PORT || 3000;

// In-memory store
const users = [];
const matches = [
  {
    id: 'ind-vs-aus-1',
    title: 'IND vs AUS - Live Demo',
    status: 'LIVE',
    score: { runs: 0, wickets: 0, overs: '0.0' },
    balls: []
  }
];

let seq = 0;
let totalBalls = 0;

// 1. Health Check
app.get('/health', (req, res) => {
  res.status(200).json({ ok: true });
});

// 2. Auth Signup
app.post('/api/auth/signup', async (req, res) => {
  const { email, password, name } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password required' });
  }
  const existing = users.find(u => u.email === email);
  if (existing) {
    return res.status(409).json({ error: 'User already exists' });
  }
  const passwordHash = await bcrypt.hash(password, 10);
  const user = { id: `u_${users.length + 1}`, email, name: name || 'Fan', role: 'fan', passwordHash };
  users.push(user);

  const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
  res.status(201).json({
    token,
    user: { id: user.id, email: user.email, name: user.name, role: user.role }
  });
});

// 3. Auth Login
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  const user = users.find(u => u.email === email);
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
  res.json({
    token,
    user: { id: user.id, email: user.email, name: user.name, role: user.role }
  });
});

// 4. Matches API
app.get('/api/matches', (req, res) => {
  res.json(matches);
});

app.get('/api/matches/:id', (req, res) => {
  const match = matches.find(m => m.id === req.params.id);
  if (!match) return res.status(404).json({ error: 'Match not found' });
  res.json(match);
});

// HTTP + WebSocket Server
const server = http.createServer(app);
const wss = new WebSocket.Server({ noServer: true });

server.on('upgrade', (request, socket, head) => {
  const parsedUrl = url.parse(request.url, true);
  const matchRoute = parsedUrl.pathname.match(/^\/ws\/matches\/([^/]+)$/);

  if (!matchRoute) {
    socket.destroy();
    return;
  }

  const token = parsedUrl.query.token;
  if (!token) {
    socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
    socket.destroy();
    return;
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    wss.handleUpgrade(request, socket, head, (ws) => {
      ws.user = decoded;
      ws.matchId = matchRoute[1];
      wss.emit('connection', ws, request);
    });
  } catch (err) {
    socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
    socket.destroy();
  }
});

// Live Ball Simulator (Every 3 seconds)
const outcomes = [
  { runs: 0, wicket: false, text: 'Dot ball, good length.' },
  { runs: 1, wicket: false, text: 'Pushed to mid-off for a single.' },
  { runs: 2, wicket: false, text: 'Nice gap, they come back for two.' },
  { runs: 4, wicket: false, text: 'FOUR! Cracked through covers!' },
  { runs: 6, wicket: false, text: 'SIX! Huge hit over long-on!' },
  { runs: 0, wicket: true, text: 'WICKET! Caught behind!' }
];

setInterval(() => {
  const match = matches[0];
  const outcome = outcomes[Math.floor(Math.random() * outcomes.length)];

  seq += 1;
  totalBalls += 1;

  if (totalBalls > 120) {
    totalBalls = 1;
    match.score = { runs: 0, wickets: 0, overs: '0.0' };
    match.balls = [];
  }

  match.score.runs += outcome.runs;
  if (outcome.wicket) match.score.wickets += 1;
  const completedOvers = Math.floor(totalBalls / 6);
  const ballInOver = totalBalls % 6;
  match.score.overs = `${completedOvers}.${ballInOver}`;

  const ballEvent = {
    type: 'ball',
    seq,
    matchId: match.id,
    runs: outcome.runs,
    wicket: outcome.wicket,
    over: match.score.overs,
    commentary: outcome.text,
    score: { ...match.score },
    timestamp: new Date().toISOString()
  };

  match.balls.push(ballEvent);
  if (match.balls.length > 100) match.balls.shift();

  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN && client.matchId === match.id) {
      client.send(JSON.stringify(ballEvent));
    }
  });
}, 3000);

server.listen(PORT, () => {
  console.log(`Krikbuzz Live server running on port ${PORT}`);
});