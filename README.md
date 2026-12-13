# Simple File Management System (Notes App)

A small web app for creating, viewing, editing and deleting text notes.

**Tech stack:** Vue.js 3 (frontend) · Node.js + Express (REST API) · SQLite (database) · Docker (bonus)

---

## 1. Project structure

```
notes-app/
├── backend/
│   ├── server.js       ← Express app: the REST API routes
│   ├── db.js           ← SQLite setup and the SQL queries
│   └── package.json
├── frontend/
│   ├── index.html      ← the single HTML page
│   ├── vite.config.js  ← Vite settings (dev proxy to the backend)
│   ├── src/
│   │   ├── main.js     ← starts the Vue app
│   │   ├── App.vue     ← the whole UI: form + list of notes
│   │   ├── api.js      ← functions that call the backend (fetch + async/await)
│   │   └── style.css   ← basic styling
│   └── package.json
├── package.json        ← root scripts: build and start everything
├── Dockerfile
└── docker-compose.yml
```

## 2. Running it on your computer

You need **Node.js 22.13 or newer** installed (check with `node -v`).

**Option A — run it the "production" way (one server, one URL):**

```bash
npm run build    # installs everything and builds the Vue app
npm start        # starts the server
```
Open http://localhost:3000

**Option B — development mode (auto-reload when you edit code):** use two terminals.

```bash
# Terminal 1
cd backend
npm install
npm run dev          # API on http://localhost:3000

# Terminal 2
cd frontend
npm install
npm run dev          # UI on http://localhost:5173
```
Open http://localhost:5173. Vite forwards every `/api/...` request to port 3000.

**Option C — Docker (bonus):**

```bash
docker compose up --build
```
Open http://localhost:3000

## 3. REST API

| Method | URL              | What it does        | Body (JSON)                     |
|--------|------------------|---------------------|---------------------------------|
| GET    | /api/notes       | List all notes      | –                               |
| GET    | /api/notes/:id   | Get one note        | –                               |
| POST   | /api/notes       | Create a note       | `{ "title": "...", "content": "..." }` |
| PUT    | /api/notes/:id   | Update a note       | `{ "title": "...", "content": "..." }` |
| DELETE | /api/notes/:id   | Delete a note       | –                               |

Status codes: `200` OK, `201` created, `204` deleted, `400` missing title, `404` note not found.

## 4. Deploying (Render — free)

1. Push this folder to a GitHub repository.
2. Go to https://render.com → **New → Web Service** → connect the repo.
3. Settings:
   - **Runtime:** Node
   - **Build Command:** `npm run build`
   - **Start Command:** `npm start`
   - **Instance type:** Free
4. Click **Deploy**. After a few minutes you get a live URL like `https://your-app.onrender.com`.

Railway works the same way (New Project → Deploy from GitHub; it detects the build/start scripts).
Render can also deploy straight from the `Dockerfile` if you choose the Docker runtime.

> **Note:** On free hosting the disk is temporary, so the SQLite file is wiped whenever the app
> restarts or is redeployed. That's fine for a demo. To keep data permanently, attach a
> persistent disk/volume and set the `DB_FILE` environment variable to a path on it.
> (Vercel and Netlify aren't used because they don't keep a long-running Express server with a database file.)

---

## 5. How the code works (explanation)

### The big picture

The app has three layers that talk to each other in a chain. The **Vue frontend** is what the user
sees in the browser. When the user clicks "Add note", the frontend sends an HTTP request (for example
`POST /api/notes`) to the **Express backend**. The backend reads the request, runs an SQL query on the
**SQLite database**, and sends the result back as JSON. The frontend receives that JSON and updates the
page. In production, the same Express server also hands the browser the built Vue files, so the whole
app lives at one URL.

### Backend — `db.js`

SQLite is a database stored in a single file (`notes.db`). Node.js has SQLite built in
(`node:sqlite`), so no extra package is needed. When the app starts, `CREATE TABLE IF NOT EXISTS` makes a `notes` table with an `id` that
numbers itself automatically, a `title`, the `content`, and two timestamps. Below that are five small
functions, one for each database action: get all notes, get one, insert, update and delete. Each uses
`db.prepare(...)` with `?` placeholders. The values are filled in by the library, not glued into the SQL
text, which protects the app from SQL injection. (Node may print an "ExperimentalWarning" about SQLite when
the server starts; that is normal and can be ignored.) `module.exports` makes the functions available to
other files.

### Backend — `server.js`

Express is a minimal web framework. `express()` creates the app, and `app.use(express.json())` tells it
to turn incoming JSON into a normal JavaScript object in `req.body`. Each route connects a **HTTP
method + URL** to a function: `app.get('/api/notes', ...)` handles reading, `app.post` handles
creating, `app.put` updating and `app.delete` deleting. This mapping of CRUD to HTTP methods is what
makes the API "RESTful". `:id` in a URL is a parameter, so a request to `/api/notes/5` gives
`req.params.id === '5'`. Each route calls the matching function from `db.js` and replies with
`res.json(...)` plus a status code such as `201` for "created" or `404` for "not found". The
`validate` helper rejects notes with an empty title with a `400` error. At the bottom,
`express.static` serves the built frontend, and the last route sends `index.html` for any non-API
page. `app.listen(PORT)` starts the server; `process.env.PORT` lets the hosting service choose the port.

### Frontend — `main.js` and `index.html`

`index.html` is an almost empty page with a `<div id="app">`. `main.js` creates the Vue application
from `App.vue` and mounts it into that div, so Vue now controls everything inside it.

### Frontend — `api.js`

This file keeps all network code in one place. The `request` helper uses `fetch`, the browser's
built-in function for HTTP requests. Because a request takes time, `fetch` returns a *Promise*, and
`await` pauses the function until the answer arrives; a function that uses `await` must be marked
`async`. The helper also checks `response.ok` and throws an error with the server's message if
something went wrong. The exported functions (`getNotes`, `createNote`, `updateNote`, `deleteNote`)
are short **arrow functions** that call `request` with the right method and URL. Other ES6+ features
used here are template literals (`` `${BASE_URL}/${id}` ``), the spread operator (`...options`), and
`import`/`export` modules.

### Frontend — `App.vue`

A `.vue` file is a *single-file component* with two main parts. The `<script setup>` part holds the
logic. `ref('')` creates a **reactive** variable: whenever its `.value` changes, Vue automatically
re-draws every part of the page that uses it. So `notes` holds the list, `title` and `content` hold
what's typed in the form, and `editingId` remembers which note is being edited (`null` means we are
creating a new one). `loadNotes` fetches all notes and stores them in `notes`. `saveNote` decides
between create and update by checking `editingId`, then reloads the list. `startEdit` copies a note's
data into the form. `removeNote` shows the browser's `confirm()` box and only deletes if the user
clicks OK. `onMounted(loadNotes)` runs `loadNotes` once when the page first appears. Each async call
is wrapped in `try/catch` so errors show up as a red message instead of crashing.

The `<template>` part is HTML with a few Vue additions. `v-model` links an input to a variable in
both directions: typing updates the variable, and changing the variable updates the input.
`@submit.prevent="saveNote"` runs `saveNote` on submit and stops the browser from reloading the page.
`@click` runs a function on click. `v-if` / `v-else-if` show an element only when a condition is
true, which is how the error message, "Loading..." and the "No notes yet" text appear and disappear.
`v-for="note in notes"` repeats the card once per note, and `:key` gives Vue a unique id for each
card. `{{ ... }}` prints a value into the page.

### Docker (bonus)

The `Dockerfile` has two stages. The first uses Node to install the frontend packages and build the Vue
app into static files. The second starts from a clean Node image, installs only the backend packages,
copies in the built frontend, and runs `server.js`. `docker-compose.yml` runs that image on port 3000
and attaches a named volume to `/app/data`, so the database file survives container restarts.
