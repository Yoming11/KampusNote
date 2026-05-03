// KampusNote — Frontend App
// Vanilla JS, no frameworks

const API = '' // same origin, Cloudflare Workers serves both API and frontend

let currentUser = null
let currentNoteId = null
let pendingDeleteId = null

// ---- Helpers ----

function getToken() {
  return localStorage.getItem('kampusnote_token')
}

function setToken(token) {
  localStorage.setItem('kampusnote_token', token)
}

function clearToken() {
  localStorage.removeItem('kampusnote_token')
  localStorage.removeItem('kampusnote_user')
}

function saveUser(user) {
  localStorage.setItem('kampusnote_user', JSON.stringify(user))
  currentUser = user
}

function loadUser() {
  try {
    const raw = localStorage.getItem('kampusnote_user')
    currentUser = raw ? JSON.parse(raw) : null
  } catch {
    currentUser = null
  }
  return currentUser
}

async function apiFetch(path, options = {}) {
  const token = getToken()
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) }
  if (token) headers['Authorization'] = `Bearer ${token}`

  const res = await fetch(`${API}${path}`, { ...options, headers })
  const data = await res.json().catch(() => ({}))
  return { ok: res.ok, status: res.status, data }
}

function showAlert(id, message, type = 'error') {
  const el = document.getElementById(id)
  if (!el) return
  el.className = `alert alert-${type}`
  el.textContent = message
  el.classList.remove('hidden')
  setTimeout(() => el.classList.add('hidden'), 5000)
}

function hideAlert(id) {
  const el = document.getElementById(id)
  if (el) el.classList.add('hidden')
}

function formatDate(str) {
  if (!str) return ''
  try { return new Date(str).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) }
  catch { return str }
}

// ---- Auth UI ----

function switchTab(tab) {
  document.querySelectorAll('.auth-tab').forEach((t, i) => {
    t.classList.toggle('active', (i === 0 && tab === 'login') || (i === 1 && tab === 'register'))
  })
  document.getElementById('login-form').classList.toggle('hidden', tab !== 'login')
  document.getElementById('register-form').classList.toggle('hidden', tab !== 'register')
}

async function handleLogin(e) {
  e.preventDefault()
  hideAlert('login-alert')
  const email = document.getElementById('login-email').value
  const password = document.getElementById('login-password').value

  const { ok, data } = await apiFetch('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password })
  })

  if (!ok) {
    showAlert('login-alert', data.error || 'Login gagal')
    return
  }

  setToken(data.token)
  saveUser(data.user)
  showApp()
}

async function handleRegister(e) {
  e.preventDefault()
  hideAlert('register-alert')
  const name = document.getElementById('reg-name').value
  const email = document.getElementById('reg-email').value
  const password = document.getElementById('reg-password').value

  const { ok, data } = await apiFetch('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ name, email, password })
  })

  if (!ok) {
    showAlert('register-alert', data.error || 'Registrasi gagal')
    return
  }

  showAlert('register-alert', 'Registrasi berhasil! Silakan login.', 'success')
  setTimeout(() => switchTab('login'), 1500)
}

function handleLogout() {
  clearToken()
  currentUser = null
  showAuth()
}

// ---- App State ----

function showAuth() {
  document.getElementById('auth-screen').style.display = ''
  document.getElementById('app-screen').classList.remove('visible')
}

function showApp() {
  document.getElementById('auth-screen').style.display = 'none'
  document.getElementById('app-screen').classList.add('visible')

  if (currentUser) {
    document.getElementById('navbar-user').textContent = currentUser.name
  }

  showPage('dashboard')
}

function showPage(page, data = undefined) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('visible'))
  document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'))

  const el = document.getElementById(`page-${page}`)
  if (el) el.classList.add('visible')

  // Mark active nav
  document.querySelectorAll('.nav-link').forEach(l => {
    if (l.getAttribute('onclick')?.includes(page)) l.classList.add('active')
  })

  if (page === 'dashboard') loadNotes()
  if (page === 'editor') setupEditor(data)
  if (page === 'profile') loadProfile()
  if (page === 'admin') loadAdminStats()
}

// ---- Notes ----

async function loadNotes() {
  const container = document.getElementById('notes-container')
  container.innerHTML = '<div class="loading">Memuat catatan...</div>'

  const { ok, data } = await apiFetch('/api/notes')

  if (!ok) {
    container.innerHTML = '<div class="empty-state"><div class="empty-state-icon">⚠️</div><div class="empty-state-title">Gagal memuat catatan</div></div>'
    return
  }

  const notes = data.notes || []

  if (notes.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">📝</div>
        <div class="empty-state-title">Belum ada catatan</div>
        <div class="empty-state-text">Buat catatan pertama Anda sekarang</div>
        <button class="btn btn-primary" onclick="showPage('editor', null)">+ Buat Catatan</button>
      </div>`
    return
  }

  container.innerHTML = `<div class="notes-grid">${notes.map(renderNoteCard).join('')}</div>`
}

function renderNoteCard(note) {
  const isPublic = note.is_public === 1 || note.is_public === true
  return `
    <div class="note-card" onclick="showPage('editor', ${JSON.stringify(note).replace(/"/g, '&quot;')})">
      <div class="note-card-title">${escapeHtml(note.title)}</div>
      <div class="note-card-content">${escapeHtml(note.content || 'Tidak ada isi catatan')}</div>
      <div class="note-card-meta">
        ${note.category ? `<span class="badge badge-category">${escapeHtml(note.category)}</span>` : ''}
        <span class="badge ${isPublic ? 'badge-public' : 'badge-private'}">${isPublic ? 'Publik' : 'Privat'}</span>
        <span class="note-card-date">${formatDate(note.note_date || note.created_at)}</span>
      </div>
      <div class="note-card-actions" onclick="event.stopPropagation()">
        <button class="btn btn-ghost btn-sm" onclick="showPage('editor', ${JSON.stringify(note).replace(/"/g, '&quot;')})">Edit</button>
        <button class="btn btn-ghost btn-sm" onclick="openDeleteModal(${note.id})">Hapus</button>
      </div>
    </div>`
}

function escapeHtml(str) {
  if (str == null) return ''
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

// ---- Note Editor ----

function setupEditor(note) {
  currentNoteId = note ? note.id : null

  document.getElementById('editor-title').textContent = note ? 'Edit Catatan' : 'Catatan Baru'
  document.getElementById('note-title').value = note?.title || ''
  document.getElementById('note-content').value = note?.content || ''
  document.getElementById('note-category').value = note?.category || ''
  document.getElementById('note-date').value = note?.note_date || ''
  document.getElementById('note-public').checked = note?.is_public === 1 || note?.is_public === true

  document.getElementById('share-btn').style.display = note ? '' : 'none'
  document.getElementById('save-btn').textContent = note ? 'Simpan Perubahan' : 'Simpan Catatan'
  hideAlert('editor-alert')
}

async function handleSaveNote(e) {
  e.preventDefault()
  hideAlert('editor-alert')

  const body = {
    title: document.getElementById('note-title').value,
    content: document.getElementById('note-content').value,
    category: document.getElementById('note-category').value,
    note_date: document.getElementById('note-date').value || null,
    is_public: document.getElementById('note-public').checked ? 1 : 0
  }

  let res
  if (currentNoteId) {
    res = await apiFetch(`/api/notes/${currentNoteId}`, { method: 'PUT', body: JSON.stringify(body) })
  } else {
    res = await apiFetch('/api/notes', { method: 'POST', body: JSON.stringify(body) })
  }

  if (!res.ok) {
    showAlert('editor-alert', res.data.error || 'Gagal menyimpan catatan')
    return
  }

  showAlert('editor-alert', 'Catatan berhasil disimpan!', 'success')

  if (!currentNoteId && res.data.note) {
    currentNoteId = res.data.note.id
    document.getElementById('editor-title').textContent = 'Edit Catatan'
    document.getElementById('share-btn').style.display = ''
  }

  setTimeout(() => showPage('dashboard'), 1200)
}

// ---- Delete ----

function openDeleteModal(noteId) {
  pendingDeleteId = noteId
  document.getElementById('delete-modal').classList.add('visible')
}

function closeDeleteModal() {
  pendingDeleteId = null
  document.getElementById('delete-modal').classList.remove('visible')
}

async function confirmDelete() {
  if (!pendingDeleteId) return
  closeDeleteModal()

  const { ok, data } = await apiFetch(`/api/notes/${pendingDeleteId}`, { method: 'DELETE' })

  if (!ok) {
    showAlert('alert-dashboard', data.error || 'Gagal menghapus catatan')
    return
  }

  loadNotes()
}

// ---- Share ----

function openShareModal() {
  document.getElementById('share-email').value = ''
  hideAlert('share-alert')
  document.getElementById('share-modal').classList.add('visible')
}

function closeShareModal() {
  document.getElementById('share-modal').classList.remove('visible')
}

async function handleShare() {
  const email = document.getElementById('share-email').value.trim()
  if (!email) {
    showAlert('share-alert', 'Email penerima harus diisi')
    return
  }

  const { ok, data } = await apiFetch(`/api/notes/${currentNoteId}/share`, {
    method: 'POST',
    body: JSON.stringify({ shared_to_email: email })
  })

  if (!ok) {
    showAlert('share-alert', data.error || 'Gagal membagikan catatan')
    return
  }

  showAlert('share-alert', 'Catatan berhasil dibagikan!', 'success')
  setTimeout(closeShareModal, 1500)
}

// ---- Profile ----

async function loadProfile() {
  if (!currentUser) return
  hideAlert('profile-alert')

  document.getElementById('profile-name').value = currentUser.name || ''
  document.getElementById('profile-email').value = currentUser.email || ''
  document.getElementById('profile-role').value = currentUser.role || 'user'
  document.getElementById('profile-created').value = formatDate(currentUser.created_at) || '-'
}

async function handleSaveProfile(e) {
  e.preventDefault()
  hideAlert('profile-alert')

  const body = {
    name: document.getElementById('profile-name').value,
    email: document.getElementById('profile-email').value
  }

  const { ok, data } = await apiFetch('/api/profile', {
    method: 'PUT',
    body: JSON.stringify(body)
  })

  if (!ok) {
    showAlert('profile-alert', data.error || 'Gagal menyimpan profil')
    return
  }

  if (data.user) {
    saveUser({ ...currentUser, ...data.user })
    document.getElementById('navbar-user').textContent = data.user.name
  }

  showAlert('profile-alert', 'Profil berhasil diupdate!', 'success')
}

// ---- Admin (hidden page — accessible via #admin) ----

async function loadAdminStats() {
  document.getElementById('stats-grid').innerHTML = '<div class="loading">Memuat statistik...</div>'
  document.getElementById('users-tbody').innerHTML = ''
  hideAlert('admin-alert')

  const { ok, data } = await apiFetch('/api/admin/stats')

  if (!ok) {
    showAlert('admin-alert', data.error || 'Gagal memuat statistik admin')
    document.getElementById('stats-grid').innerHTML = ''
    return
  }

  document.getElementById('stats-grid').innerHTML = `
    <div class="stat-card"><div class="stat-number">${data.total_users}</div><div class="stat-label">Total Pengguna</div></div>
    <div class="stat-card"><div class="stat-number">${data.total_notes}</div><div class="stat-label">Total Catatan</div></div>
    <div class="stat-card"><div class="stat-number">${data.total_shares}</div><div class="stat-label">Total Berbagi</div></div>
  `

  const tbody = document.getElementById('users-tbody')
  tbody.innerHTML = (data.users || []).map(u => `
    <tr>
      <td>${u.id}</td>
      <td>${escapeHtml(u.name)}</td>
      <td>${escapeHtml(u.email)}</td>
      <td><span class="badge ${u.role === 'admin' ? 'badge-public' : 'badge-private'}">${u.role}</span></td>
      <td>${formatDate(u.created_at)}</td>
    </tr>
  `).join('')
}

// ---- Hash-based navigation ----

function handleHash() {
  const hash = location.hash.slice(1)
  if (hash === 'admin' && getToken()) {
    showPage('admin')
  }
}

window.addEventListener('hashchange', handleHash)

// ---- Init ----

function init() {
  const token = getToken()
  const user = loadUser()

  if (token && user) {
    showApp()
  } else {
    showAuth()
  }

  handleHash()
}

init()
