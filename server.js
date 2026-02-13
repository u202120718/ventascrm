const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DB_PATH = path.join(__dirname, 'data.json');

app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use(express.static(__dirname));

function readDb() {
  if (!fs.existsSync(DB_PATH)) {
    return { users: [], sales: [], clients: [], events: [] };
  }
  return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
}

function writeDb(data) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/state', (_req, res) => {
  res.json(readDb());
});

app.put('/api/state', (req, res) => {
  const payload = req.body || {};
  const next = {
    users: Array.isArray(payload.users) ? payload.users : [],
    sales: Array.isArray(payload.sales) ? payload.sales : [],
    clients: Array.isArray(payload.clients) ? payload.clients : [],
    events: Array.isArray(payload.events) ? payload.events : []
  };
  writeDb(next);
  res.json({ ok: true });
});

app.post('/api/login', (req, res) => {
  const { username, password } = req.body || {};
  const db = readDb();
  const user = db.users.find(
    (u) => u.username === username && u.password === password && u.active !== false
  );
  if (!user) {
    return res.status(401).json({ ok: false, message: 'Credenciales inválidas' });
  }
  res.json({ ok: true, user });
});

app.listen(PORT, () => {
  console.log(`VentasCRM backend running on http://localhost:${PORT}`);
});
