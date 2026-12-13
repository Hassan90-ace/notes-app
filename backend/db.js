// db.js — sets up the SQLite database and gives us functions to use it.
// We use SQLite that is built into Node.js itself (node:sqlite),
// so there is nothing extra to install or compile.
const { DatabaseSync } = require('node:sqlite');
const path = require('path');

// The database is a single file. If it doesn't exist yet, SQLite creates it.
const dbFile = process.env.DB_FILE || path.join(__dirname, 'notes.db');
const db = new DatabaseSync(dbFile);

// Create the "notes" table the first time the app runs.
db.exec(`
  CREATE TABLE IF NOT EXISTS notes (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    title      TEXT NOT NULL,
    content    TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  )
`);

// Each function below runs one SQL statement.
// The "?" marks are placeholders — SQLite fills them in safely
// (this protects us from SQL injection).
const getAllNotes = () =>
  db.prepare('SELECT * FROM notes ORDER BY updated_at DESC, id DESC').all();

const getNoteById = (id) =>
  db.prepare('SELECT * FROM notes WHERE id = ?').get(id);

const createNote = (title, content) => {
  const result = db
    .prepare('INSERT INTO notes (title, content) VALUES (?, ?)')
    .run(title, content);
  return getNoteById(Number(result.lastInsertRowid));
};

const updateNote = (id, title, content) => {
  const result = db
    .prepare(
      "UPDATE notes SET title = ?, content = ?, updated_at = datetime('now') WHERE id = ?"
    )
    .run(title, content, id);
  return result.changes > 0 ? getNoteById(id) : null;
};

const deleteNote = (id) =>
  db.prepare('DELETE FROM notes WHERE id = ?').run(id).changes > 0;

module.exports = { getAllNotes, getNoteById, createNote, updateNote, deleteNote };
