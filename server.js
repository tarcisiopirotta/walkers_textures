const express = require('express');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'walker-particles-secret-key-change-in-production';

// ── Middleware ─────────────────────────────────────────
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});
app.use(express.json());
app.use(express.static(path.join(__dirname)));

// ── Database ───────────────────────────────────────────
const db = new Database('data.db');
db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS presets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    config TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id)
  );
`);

// ── Auth middleware ────────────────────────────────────
function authenticate(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Token requerido' });
  }
  try {
    const token = header.split(' ')[1];
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ error: 'Token inválido' });
  }
}

// ══════════════════════════════════════════════════════
//  AUTH ROUTES
// ══════════════════════════════════════════════════════

app.post('/api/register', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password || username.length < 3 || password.length < 4) {
    return res.status(400).json({ error: 'Usuario (mín 3) y contraseña (mín 4)' });
  }
  try {
    const hash = bcrypt.hashSync(password, 10);
    const stmt = db.prepare('INSERT INTO users (username, password) VALUES (?, ?)');
    const result = stmt.run(username, hash);
    const token = jwt.sign({ id: result.lastInsertRowid, username }, JWT_SECRET, { expiresIn: '30d' });
    res.json({ token, username });
  } catch (e) {
    if (e.message.includes('UNIQUE')) {
      return res.status(409).json({ error: 'El usuario ya existe' });
    }
    res.status(500).json({ error: 'Error al registrar' });
  }
});

app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Usuario y contraseña requeridos' });
  }
  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
  if (!user || !bcrypt.compareSync(password, user.password)) {
    return res.status(401).json({ error: 'Usuario o contraseña incorrectos' });
  }
  const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: '30d' });
  res.json({ token, username: user.username });
});

app.get('/api/me', authenticate, (req, res) => {
  res.json({ username: req.user.username });
});

// ══════════════════════════════════════════════════════
//  PRESET ROUTES
// ══════════════════════════════════════════════════════

// Save a preset
app.post('/api/presets', authenticate, (req, res) => {
  const { name, config } = req.body;
  if (!name || !config) {
    return res.status(400).json({ error: 'Nombre y configuración requeridos' });
  }
  // Check if name already exists for this user → update
  const existing = db.prepare('SELECT id FROM presets WHERE user_id = ? AND name = ?').get(req.user.id, name);
  if (existing) {
    db.prepare('UPDATE presets SET config = ?, updated_at = datetime(\'now\') WHERE id = ?').run(JSON.stringify(config), existing.id);
    return res.json({ id: existing.id, name, updated: true });
  }
  const stmt = db.prepare('INSERT INTO presets (user_id, name, config) VALUES (?, ?, ?)');
  const result = stmt.run(req.user.id, name, JSON.stringify(config));
  res.json({ id: result.lastInsertRowid, name });
});

// List presets
app.get('/api/presets', authenticate, (req, res) => {
  const presets = db.prepare('SELECT id, name, config, created_at, updated_at FROM presets WHERE user_id = ? ORDER BY updated_at DESC').all(req.user.id);
  res.json(presets.map(p => ({ ...p, config: JSON.parse(p.config) })));
});

// Get single preset
app.get('/api/presets/:id', authenticate, (req, res) => {
  const preset = db.prepare('SELECT * FROM presets WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!preset) return res.status(404).json({ error: 'Preset no encontrado' });
  res.json({ ...preset, config: JSON.parse(preset.config) });
});

// Delete preset
app.delete('/api/presets/:id', authenticate, (req, res) => {
  const stmt = db.prepare('DELETE FROM presets WHERE id = ? AND user_id = ?');
  const result = stmt.run(req.params.id, req.user.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Preset no encontrado' });
  res.json({ ok: true });
});

// ══════════════════════════════════════════════════════
//  START
// ══════════════════════════════════════════════════════

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Walker Particles server running on http://localhost:${PORT}`);
});
