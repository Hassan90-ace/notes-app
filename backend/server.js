// server.js — the Express REST API. It also serves the built Vue app.
const express = require('express');
const cors = require('cors');
const path = require('path');
const notes = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());          // allow the frontend to call the API during development
app.use(express.json());  // read JSON from request bodies into req.body

// Small helper: checks that the title is present.
function validate(body) {
  const title = (body.title || '').trim();
  const content = (body.content || '').trim();
  if (!title) return { error: 'Title is required' };
  return { title, content };
}

// ---------- REST API routes ----------

// READ all notes
app.get('/api/notes', (req, res) => {
  res.json(notes.getAllNotes());
});

// READ one note
app.get('/api/notes/:id', (req, res) => {
  const note = notes.getNoteById(req.params.id);
  if (!note) return res.status(404).json({ error: 'Note not found' });
  res.json(note);
});

// CREATE a note
app.post('/api/notes', (req, res) => {
  const { title, content, error } = validate(req.body);
  if (error) return res.status(400).json({ error });
  res.status(201).json(notes.createNote(title, content));
});

// UPDATE a note
app.put('/api/notes/:id', (req, res) => {
  const { title, content, error } = validate(req.body);
  if (error) return res.status(400).json({ error });
  const updated = notes.updateNote(req.params.id, title, content);
  if (!updated) return res.status(404).json({ error: 'Note not found' });
  res.json(updated);
});

// DELETE a note
app.delete('/api/notes/:id', (req, res) => {
  const deleted = notes.deleteNote(req.params.id);
  if (!deleted) return res.status(404).json({ error: 'Note not found' });
  res.status(204).end(); // 204 = success, nothing to send back
});

// ---------- Serve the Vue frontend (after "npm run build") ----------
const distPath = path.join(__dirname, '..', 'frontend', 'dist');
app.use(express.static(distPath));
app.get(/^\/(?!api).*/, (req, res) => {
  res.sendFile(path.join(distPath, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
