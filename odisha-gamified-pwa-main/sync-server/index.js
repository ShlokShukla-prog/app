const express = require('express');
const fs = require('fs');
const path = require('path');
const bodyParser = require('body-parser');

const PORT = process.env.PORT || 4000;
const STATE_FILE = path.join(__dirname, 'server_state.json');

let state = { courses: [], points: {} };

// load state from file if exists
try {
  if (fs.existsSync(STATE_FILE)) {
    const raw = fs.readFileSync(STATE_FILE, 'utf8');
    state = JSON.parse(raw);
    console.log('Loaded state from', STATE_FILE);
  }
} catch (e) {
  console.warn('Failed to load state file', e);
}

function persist() {
  try {
    fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2));
  } catch (e) {
    console.error('Failed to persist state', e);
  }
}

const app = express();
app.use(bodyParser.json());

// Accepts actions and applies them to server state
app.post('/sync/actions', (req, res) => {
  const actions = req.body && Array.isArray(req.body.actions) ? req.body.actions : [];
  if (actions.length === 0) return res.status(400).json({ error: 'no actions' });

  actions.forEach(act => {
    if (act.type === 'add_course' && act.course) {
      if (!state.courses.includes(act.course)) state.courses.push(act.course);
    } else if (act.type === 'points' && act.username) {
      state.points[act.username] = (state.points[act.username] || 0) + Number(act.points || 0);
    }
  });

  persist();
  return res.json({ ok: true });
});

// Return current server state
app.get('/sync/state', (req, res) => {
  res.json(state);
});

app.listen(PORT, () => {
  console.log(`Sync server listening on http://localhost:${PORT}`);
});
