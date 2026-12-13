<script setup>
// ---------------- LOGIC (JavaScript) ----------------
import { ref, onMounted } from 'vue';
import { getNotes, createNote, updateNote, deleteNote } from './api.js';

// ref() creates "reactive" variables: when they change, the page updates itself.
const notes = ref([]);          // list of all notes
const title = ref('');          // form: title input
const content = ref('');        // form: content textarea
const editingId = ref(null);    // id of the note being edited (null = creating)
const error = ref('');          // error message to show
const loading = ref(false);

// Load all notes from the backend
async function loadNotes() {
  loading.value = true;
  try {
    notes.value = await getNotes();
    error.value = '';
  } catch (err) {
    error.value = err.message;
  } finally {
    loading.value = false;
  }
}

// Runs when the form is submitted — creates OR updates depending on editingId
async function saveNote() {
  if (!title.value.trim()) {
    error.value = 'Please enter a title.';
    return;
  }
  const note = { title: title.value, content: content.value };

  try {
    if (editingId.value) {
      await updateNote(editingId.value, note);
    } else {
      await createNote(note);
    }
    resetForm();
    await loadNotes();
  } catch (err) {
    error.value = err.message;
  }
}

// Fill the form with an existing note so the user can edit it
function startEdit(note) {
  editingId.value = note.id;
  title.value = note.title;
  content.value = note.content;
  error.value = '';
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Ask for confirmation, then delete
async function removeNote(note) {
  if (!confirm(`Delete "${note.title}"?`)) return;
  try {
    await deleteNote(note.id);
    if (editingId.value === note.id) resetForm();
    await loadNotes();
  } catch (err) {
    error.value = err.message;
  }
}

function resetForm() {
  editingId.value = null;
  title.value = '';
  content.value = '';
  error.value = '';
}

// Turn the database date into something readable
const formatDate = (iso) => new Date(iso.replace(' ', 'T') + 'Z').toLocaleString();

// When the page first opens, load the notes
onMounted(loadNotes);
</script>

<template>
  <!-- ---------------- PAGE STRUCTURE (HTML) ---------------- -->
  <main class="container">
    <h1>📂 My Notes</h1>

    <!-- Form: used for both Create and Update -->
    <form class="card" @submit.prevent="saveNote">
      <h2>{{ editingId ? 'Edit note' : 'New note' }}</h2>

      <input v-model="title" placeholder="Title" maxlength="100" />
      <textarea v-model="content" placeholder="Write your note..." rows="4"></textarea>

      <p v-if="error" class="error">{{ error }}</p>

      <div class="actions">
        <button type="submit">{{ editingId ? 'Update' : 'Add note' }}</button>
        <button v-if="editingId" type="button" class="secondary" @click="resetForm">
          Cancel
        </button>
      </div>
    </form>

    <!-- List of notes -->
    <p v-if="loading">Loading...</p>
    <p v-else-if="notes.length === 0" class="empty">No notes yet. Add your first one above.</p>

    <div class="grid">
      <article v-for="note in notes" :key="note.id" class="card note">
        <h3>{{ note.title }}</h3>
        <p class="content">{{ note.content }}</p>
        <small>Updated {{ formatDate(note.updated_at) }}</small>
        <div class="actions">
          <button class="secondary" @click="startEdit(note)">Edit</button>
          <button class="danger" @click="removeNote(note)">Delete</button>
        </div>
      </article>
    </div>
  </main>
</template>
