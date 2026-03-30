function setMessage(message, isError = false, targetId = 'msg') {
  const box = document.getElementById(targetId);
  if (!box) return;
  box.textContent = message || '';
  box.classList.toggle('error', Boolean(message) && isError);
  box.classList.toggle('success', Boolean(message) && !isError);
}

async function postJson(url, payload) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await response.json();
  return { response, data };
}

async function fetchJson(url, options = {}) {
  const response = await fetch(url, options);
  const data = await response.json();
  return { response, data };
}

function fillEmailInputs(email) {
  ['verifyEmail', 'resendVerifyEmail', 'resetEmail'].forEach(id => {
    const input = document.getElementById(id);
    if (input && email) input.value = email;
  });
}

const params = new URLSearchParams(location.search);
const emailFromQuery = params.get('email');
if (emailFromQuery) fillEmailInputs(emailFromQuery);

if (document.getElementById('registerForm')) {
  document.getElementById('registerForm').onsubmit = async event => {
    event.preventDefault();
    const form = event.target;
    const { response, data } = await postJson('/auth/register', {
      fullName: form.fullName.value.trim(),
      username: form.username.value.trim(),
      email: form.email.value.trim(),
      password: form.password.value
    });
    setMessage(data.message, !response.ok);
    if (response.ok) {
      setTimeout(() => {
        location.href = `/verify.html?email=${encodeURIComponent(data.email)}`;
      }, 1200);
    }
  };
}

if (document.getElementById('verifyForm')) {
  document.getElementById('verifyForm').onsubmit = async event => {
    event.preventDefault();
    const form = event.target;
    const { response, data } = await postJson('/auth/verify-register-otp', {
      email: form.email.value.trim(),
      otp: form.otp.value.trim()
    });
    setMessage(data.message, !response.ok);
    if (response.ok) {
      setTimeout(() => {
        location.href = '/login.html';
      }, 1200);
    }
  };
}

if (document.getElementById('resendVerifyForm')) {
  document.getElementById('resendVerifyForm').onsubmit = async event => {
    event.preventDefault();
    const form = event.target;
    const { response, data } = await postJson('/auth/resend-verification-otp', {
      email: form.email.value.trim()
    });
    setMessage(data.message, !response.ok);
    if (response.ok) fillEmailInputs(form.email.value.trim());
  };
}

if (document.getElementById('loginForm')) {
  document.getElementById('loginForm').onsubmit = async event => {
    event.preventDefault();
    const form = event.target;
    const { response, data } = await postJson('/auth/login', {
      identifier: form.identifier.value.trim(),
      password: form.password.value
    });
    setMessage(data.message, !response.ok);
    if (response.ok) {
      setTimeout(() => {
        location.href = '/dashboard.html';
      }, 1000);
      return;
    }
    if (data.needsVerification && data.email) {
      setTimeout(() => {
        location.href = `/verify.html?email=${encodeURIComponent(data.email)}`;
      }, 1400);
    }
  };
}

if (document.getElementById('forgotForm')) {
  document.getElementById('forgotForm').onsubmit = async event => {
    event.preventDefault();
    const email = event.target.email.value.trim();
    const { response, data } = await postJson('/auth/forgot-password', { email });
    setMessage(data.message, !response.ok);
    if (response.ok) {
      setTimeout(() => {
        location.href = `/reset.html?email=${encodeURIComponent(email)}`;
      }, 1200);
    }
  };
}

if (document.getElementById('resetForm')) {
  document.getElementById('resetForm').onsubmit = async event => {
    event.preventDefault();
    const form = event.target;
    const { response, data } = await postJson('/auth/reset-password', {
      email: form.email.value.trim(),
      otp: form.otp.value.trim(),
      newPassword: form.newPassword.value
    });
    setMessage(data.message, !response.ok);
    if (response.ok) {
      setTimeout(() => {
        location.href = '/login.html';
      }, 1200);
    }
  };
}

function logout(redirectTo = '/login.html') {
  fetch('/auth/logout', { method: 'POST' }).then(() => {
    location.href = redirectTo;
  });
}

if (document.body.classList.contains('home-page')) {
  const homeLoginLink = document.getElementById('homeLoginLink');
  const homeHeroLoginLink = document.getElementById('homeHeroLoginLink');

  fetchJson('/auth/me')
    .then(({ response, data }) => {
      if (!response.ok || !data.user) return;

      if (homeLoginLink) {
        homeLoginLink.href = '/dashboard.html';
        homeLoginLink.textContent = data.user.full_name || data.user.username;
      }

      if (homeHeroLoginLink) {
        homeHeroLoginLink.href = '/dashboard.html';
        homeHeroLoginLink.textContent = 'Mo so cua toi';
      }
    })
    .catch(() => {});
}

if (document.body.classList.contains('dashboard-page')) {
  const state = {
    mode: 'notes',
    selectedNoteId: null,
    sidebarNotes: [],
    sidebarExpanded: false,
    gridNotes: [],
    viewingNote: null,
    drafts: {},
    unlockedPasswords: {},
    currentUser: null
  };

  const usernameEl = document.getElementById('currentUsername');
  const notesGrid = document.getElementById('notesGrid');
  const sidebarNotesList = document.getElementById('sidebarNotesList');
  const toggleSidebarNotesBtn = document.getElementById('toggleSidebarNotesBtn');
  const mainSectionTitle = document.getElementById('mainSectionTitle');
  const dashboardHint = document.getElementById('dashboardHint');
  const noteViewer = document.getElementById('noteViewer');
  const noteSearchInput = document.getElementById('noteSearchInput');
  const noteModal = document.getElementById('noteModal');
  const noteModalTitle = document.getElementById('noteModalTitle');
  const editingNoteId = document.getElementById('editingNoteId');
  const noteTitleInput = document.getElementById('noteTitleInput');
  const noteContentInput = document.getElementById('noteContentInput');
  const noteTextColorInput = document.getElementById('noteTextColorInput');
  const noteFontSizeSelect = document.getElementById('noteFontSizeSelect');
  const notePasswordInput = document.getElementById('notePasswordInput');
  const notePasswordConfirmInput = document.getElementById('notePasswordConfirmInput');
  const notePasswordPanelTitle = document.getElementById('notePasswordPanelTitle');
  const notePasswordPanelHint = document.getElementById('notePasswordPanelHint');
  const notePasswordInputLabel = document.getElementById('notePasswordInputLabel');
  const notePasswordConfirmLabel = document.getElementById('notePasswordConfirmLabel');
  const noteViewModal = document.getElementById('noteViewModal');
  const noteViewSectionTag = document.getElementById('noteViewSectionTag');
  const noteViewTitle = document.getElementById('noteViewTitle');
  const noteViewMeta = document.getElementById('noteViewMeta');
  const noteViewContent = document.getElementById('noteViewContent');
  const noteViewEditBtn = document.getElementById('noteViewEditBtn');
  const noteViewTrashBtn = document.getElementById('noteViewTrashBtn');
  const noteUnlockPanel = document.getElementById('noteUnlockPanel');
  const noteUnlockPasswordInput = document.getElementById('noteUnlockPasswordInput');
  const noteUnlockBtn = document.getElementById('noteUnlockBtn');
  const showMyNotesBtn = document.getElementById('showMyNotesBtn');
  const showTrashBtn = document.getElementById('showTrashBtn');
  const dashboardUserToggle = document.getElementById('dashboardUserToggle');
  const dashboardUserDropdown = document.getElementById('dashboardUserDropdown');
  const openSettingsBtn = document.getElementById('openSettingsBtn');
  const dashboardLogoutBtn = document.getElementById('dashboardLogoutBtn');
  const switchAccountBtn = document.getElementById('switchAccountBtn');
  const settingsModal = document.getElementById('settingsModal');
  const closeSettingsModalBtn = document.getElementById('closeSettingsModalBtn');
  const settingsForm = document.getElementById('settingsForm');
  const settingsFullNameInput = document.getElementById('settingsFullNameInput');
  const settingsUsernameInput = document.getElementById('settingsUsernameInput');
  const settingsEmailInput = document.getElementById('settingsEmailInput');
  const settingsBirthDateInput = document.getElementById('settingsBirthDateInput');
  const settingsGenderInput = document.getElementById('settingsGenderInput');
  const requestDeleteAccountForm = document.getElementById('requestDeleteAccountForm');
  const confirmDeleteAccountForm = document.getElementById('confirmDeleteAccountForm');
  const deleteAccountConfirmInput = document.getElementById('deleteAccountConfirmInput');
  const deleteAccountPasswordInput = document.getElementById('deleteAccountPasswordInput');
  const deleteAccountOtpInput = document.getElementById('deleteAccountOtpInput');

  function setActiveMode(mode) {
    const isTrash = mode === 'trash';
    showMyNotesBtn.classList.toggle('active', !isTrash);
    showTrashBtn.classList.toggle('active', isTrash);
  }

  function formatDate(value) {
    return new Date(value).toLocaleString('vi-VN');
  }

  function escapeHtml(value = '') {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function looksLikeHtml(content = '') {
    return /<\/?[a-z][\s\S]*>/i.test(content);
  }

  function formatStoredContent(content = '') {
    if (looksLikeHtml(content)) return content;
    return escapeHtml(content).replace(/\n/g, '<br>');
  }

  function getEditorContentHtml() {
    const html = noteContentInput.innerHTML.trim();
    const text = noteContentInput.textContent.replace(/\u00a0/g, ' ').trim();
    return text ? html : '';
  }

  function fillEditorContent(content = '') {
    noteContentInput.innerHTML = formatStoredContent(content);
  }

  function setNoteViewerVisible(visible) {
    noteViewer.classList.toggle('hidden', !visible);
  }

  function resetViewer(title, text, visible = false) {
    noteViewer.className = 'note-viewer empty';
    noteViewer.innerHTML = `
      <div class="note-viewer-placeholder">
        <h2>${title}</h2>
        <p>${text}</p>
      </div>
    `;
    setNoteViewerVisible(visible);
  }

  function getDraftKey(noteId = editingNoteId.value) {
    return noteId ? `note-${noteId}` : 'new-note';
  }

  function saveCurrentDraft() {
    if (noteModal.classList.contains('hidden')) return;
    const title = noteTitleInput.value.trim();
    const content = getEditorContentHtml();
    const key = getDraftKey();

    if (!title && !content) {
      delete state.drafts[key];
      return;
    }

    state.drafts[key] = { title, content };
  }

  function clearDraft(noteId = editingNoteId.value) {
    delete state.drafts[getDraftKey(noteId)];
  }

  function resetEditorSecurityFields(note = null) {
    notePasswordInput.value = '';
    notePasswordConfirmInput.value = '';

    if (!note) {
      notePasswordPanelTitle.textContent = 'Mat khau cua trang nhat ky';
      notePasswordPanelHint.textContent = 'Moi trang nhat ky moi can mot mat khau rieng de mo khoa khi xem.';
      notePasswordInputLabel.textContent = 'Mat khau trang nhat ky';
      notePasswordConfirmLabel.textContent = 'Nhap lai mat khau';
      notePasswordInput.placeholder = 'Nhap mat khau de bao ve trang nay';
      notePasswordConfirmInput.placeholder = 'Nhap lai de xac nhan';
      return;
    }

    if (note.is_locked) {
      notePasswordPanelTitle.textContent = 'Doi mat khau trang nhat ky';
      notePasswordPanelHint.textContent = 'De trong neu muon giu nguyen mat khau cu. Neu nhap moi, ban se dung mat khau moi de mo khoa trang nay tu lan sau.';
      notePasswordInputLabel.textContent = 'Mat khau moi';
      notePasswordConfirmLabel.textContent = 'Nhap lai mat khau moi';
      notePasswordInput.placeholder = 'De trong neu khong doi';
      notePasswordConfirmInput.placeholder = 'Nhap lai mat khau moi';
      return;
    }

    notePasswordPanelTitle.textContent = 'Bat khoa mat khau cho trang nhat ky';
    notePasswordPanelHint.textContent = 'Trang cu nay chua co lop khoa thu hai. Dat mat khau moi de bao ve tu bay gio.';
    notePasswordInputLabel.textContent = 'Mat khau moi';
    notePasswordConfirmLabel.textContent = 'Nhap lai mat khau moi';
    notePasswordInput.placeholder = 'Nhap mat khau moi neu muon bat khoa';
    notePasswordConfirmInput.placeholder = 'Nhap lai mat khau moi';
  }

  function openNoteModal(note = null) {
    noteModal.classList.remove('hidden');
    const noteId = note?.id || '';
    const draft = state.drafts[getDraftKey(noteId)];

    if (note) {
      noteModalTitle.textContent = 'Chinh sua trang nhat ky';
      editingNoteId.value = noteId;
      noteTitleInput.value = draft?.title ?? note.title;
      fillEditorContent(draft?.content ?? note.content);
      resetEditorSecurityFields(note);
    } else {
      noteModalTitle.textContent = 'Viet nhat ky moi';
      editingNoteId.value = '';
      noteTitleInput.value = draft?.title ?? '';
      fillEditorContent(draft?.content ?? '');
      resetEditorSecurityFields();
    }

    setMessage('');
    setTimeout(() => noteContentInput.focus(), 0);
  }

  function closeNoteModal(preserveDraft = true) {
    if (preserveDraft) saveCurrentDraft();
    noteModal.classList.add('hidden');
    editingNoteId.value = '';
    noteTitleInput.value = '';
    fillEditorContent('');
    resetEditorSecurityFields();
    setMessage('');
  }

  function clearViewMessage() {
    setMessage('', false, 'noteViewMsg');
  }

  function closeNoteViewModal() {
    noteViewModal.classList.add('hidden');
    noteUnlockPasswordInput.value = '';
    clearViewMessage();
    state.viewingNote = null;
  }

  function openSettingsModal() {
    if (!state.currentUser) return;
    settingsFullNameInput.value = state.currentUser.full_name || '';
    settingsUsernameInput.value = state.currentUser.username || '';
    settingsEmailInput.value = state.currentUser.email || '';
    settingsBirthDateInput.value = state.currentUser.birth_date ? String(state.currentUser.birth_date).slice(0, 10) : '';
    settingsGenderInput.value = state.currentUser.gender || '';
    deleteAccountConfirmInput.value = '';
    deleteAccountPasswordInput.value = '';
    deleteAccountOtpInput.value = '';
    setMessage('', false, 'settingsMsg');
    settingsModal.classList.remove('hidden');
  }

  function closeSettingsModal() {
    settingsModal.classList.add('hidden');
  }

  function renderSidebarNotes() {
    sidebarNotesList.innerHTML = '';
    if (!state.sidebarNotes.length) {
      const message = state.mode === 'trash'
        ? 'Chua co trang nhat ky nao trong thung rac.'
        : state.mode === 'search'
          ? 'Khong tim thay trang nhat ky phu hop nao.'
          : 'Chua co trang nhat ky nao.';
      sidebarNotesList.innerHTML = `<li class="sidebar-empty">${message}</li>`;
      toggleSidebarNotesBtn.classList.add('hidden');
      return;
    }

    const visibleNotes = state.sidebarNotes.slice(0, state.sidebarExpanded ? state.sidebarNotes.length : 4);

    visibleNotes.forEach(note => {
      const item = document.createElement('li');
      item.className = `sidebar-note-item${note.id === state.selectedNoteId ? ' selected' : ''}`;
      item.innerHTML = `
        <button type="button">
          <strong>${escapeHtml(note.title)}</strong>
          <span>${state.mode === 'trash' ? 'Da xoa: ' : 'Viet luc: '}${formatDate(note.deleted_at || note.created_at)}</span>
        </button>
      `;
      item.querySelector('button').onclick = () => {
        if (state.mode === 'trash') {
          state.selectedNoteId = note.id;
          renderSidebarNotes();
          renderTrashPreview(note);
        } else {
          loadNoteDetail(note.id);
        }
      };
      sidebarNotesList.appendChild(item);
    });

    if (state.sidebarNotes.length > 4) {
      toggleSidebarNotesBtn.classList.remove('hidden');
      toggleSidebarNotesBtn.textContent = state.sidebarExpanded ? 'Rut gon' : 'Xem them';
    } else {
      toggleSidebarNotesBtn.classList.add('hidden');
    }
  }

  function renderNotesGrid() {
    notesGrid.innerHTML = '';
    if (!state.gridNotes.length) {
      const message = state.mode === 'trash'
        ? 'Chua co trang nhat ky nao trong thung rac.'
        : state.mode === 'search'
          ? 'Khong tim thay trang nhat ky phu hop nao.'
          : 'Chua co trang nhat ky nao.';
      notesGrid.innerHTML = `<article class="note-card empty-card"><p>${message}</p></article>`;
      return;
    }

    state.gridNotes.forEach(note => {
      const card = document.createElement('article');
      card.className = 'note-card';
      card.innerHTML = `
        <div class="note-card-icon"></div>
        <h3>${escapeHtml(note.title)}</h3>
        <p>${state.mode === 'trash' ? 'Da xoa luc ' : 'Cap nhat luc '}${formatDate(note.deleted_at || note.updated_at || note.created_at)}</p>
      `;
      card.onclick = () => {
        if (state.mode === 'trash') {
          state.selectedNoteId = note.id;
          renderSidebarNotes();
          renderTrashPreview(note);
        } else {
          loadNoteDetail(note.id);
        }
      };
      notesGrid.appendChild(card);
    });
  }

  function renderTrashPreview(note) {
    noteViewer.className = 'note-viewer';
    setNoteViewerVisible(true);
    noteViewer.innerHTML = `
      <div class="note-viewer-head">
        <div>
          <p class="section-tag">Thung rac</p>
          <h2>${escapeHtml(note.title)}</h2>
          <p class="note-meta">Da xoa luc ${formatDate(note.deleted_at)}</p>
        </div>
      </div>
      <div class="note-viewer-body">
        <p>Trang nhat ky nay dang nam trong thung rac va se bi xoa tu dong sau 30 ngay neu ban khong khoi phuc.</p>
      </div>
      <div class="note-viewer-actions">
        <button type="button" id="restoreNoteBtn">Khoi phuc</button>
        <button type="button" class="danger-btn" id="deleteForeverBtn">Xoa vinh vien</button>
      </div>
    `;

    document.getElementById('restoreNoteBtn').onclick = async () => {
      const { response, data } = await postJson(`/notes/${note.id}/restore`, {});
      setMessage(data.message, !response.ok);
      if (response.ok) loadMyNotes();
    };

    document.getElementById('deleteForeverBtn').onclick = async () => {
      const { response, data } = await fetchJson(`/notes/${note.id}/permanent`, { method: 'DELETE' });
      setMessage(data.message, !response.ok);
      if (response.ok) loadTrashNotes();
    };
  }

  function setViewLockedState(note) {
    state.viewingNote = note;
    noteViewSectionTag.textContent = note.is_locked ? 'Trang nhat ky duoc bao ve' : 'Chi tiet trang nhat ky';
    noteViewTitle.textContent = note.title;
    noteViewMeta.textContent = `Viet luc ${formatDate(note.created_at)} • Cap nhat ${formatDate(note.updated_at)}`;
    noteUnlockPanel.classList.toggle('hidden', !note.is_locked);
    noteViewContent.innerHTML = note.is_locked
      ? '<p>Trang nhat ky nay dang duoc ma hoa. Nhap dung mat khau de giai ma noi dung.</p>'
      : '<p>Dang tai noi dung...</p>';
    noteViewEditBtn.disabled = true;
    noteViewTrashBtn.disabled = note.is_locked;
    noteViewModal.classList.remove('hidden');
    clearViewMessage();
  }

  function setViewUnlockedState(note) {
    state.viewingNote = note;
    noteViewSectionTag.textContent = note.is_legacy ? 'Chi tiet trang nhat ky' : 'Trang nhat ky da mo khoa';
    noteViewTitle.textContent = note.title;
    noteViewMeta.textContent = `Viet luc ${formatDate(note.created_at)} • Cap nhat ${formatDate(note.updated_at)}`;
    noteUnlockPanel.classList.add('hidden');
    noteViewContent.innerHTML = formatStoredContent(note.content);
    noteViewEditBtn.disabled = false;
    noteViewTrashBtn.disabled = false;
    noteViewModal.classList.remove('hidden');
    clearViewMessage();
  }

  async function unlockCurrentNote(notePassword = '', silent = false) {
    if (!state.viewingNote?.id) return false;

    const { response, data } = await postJson(`/notes/${state.viewingNote.id}/unlock`, { notePassword });
    if (!response.ok) {
      if (state.viewingNote?.id) delete state.unlockedPasswords[state.viewingNote.id];
      if (!silent) setMessage(data.message, true, 'noteViewMsg');
      return false;
    }

    if (data.is_locked) {
      state.unlockedPasswords[data.id] = notePassword;
    }
    setViewUnlockedState(data);
    noteUnlockPasswordInput.value = '';
    return true;
  }

  async function loadNoteDetail(noteId) {
    const { response, data } = await fetchJson(`/notes/${noteId}`);
    if (!response.ok) {
      setMessage(data.message, true);
      return;
    }

    state.selectedNoteId = noteId;
    renderSidebarNotes();
    resetViewer(
      escapeHtml(data.title),
      'Trang nhat ky nay dang mo trong cua so rieng. Ban can mo khoa dung mat khau moi xem duoc noi dung that.',
      false
    );

    setViewLockedState(data);

    if (!data.is_locked) {
      await unlockCurrentNote('', true);
      return;
    }

    const cachedPassword = state.unlockedPasswords[noteId];
    if (cachedPassword) {
      const unlocked = await unlockCurrentNote(cachedPassword, true);
      if (!unlocked) setViewLockedState(data);
    }
  }

  async function loadCurrentUser() {
    const { response, data } = await fetchJson('/auth/me');
    if (response.ok) {
      state.currentUser = data.user;
      usernameEl.textContent = data.user.full_name || data.user.username;
    }
  }

  async function loadMyNotes() {
    state.mode = 'notes';
    state.selectedNoteId = null;
    state.sidebarExpanded = false;
    noteSearchInput.value = '';
    setActiveMode('notes');
    mainSectionTitle.textContent = 'Trang nhat ky cua toi';
    dashboardHint.textContent = 'Chon mot trang de mo rieng, hoac nhan dau cong de viet them mot ngay moi.';
    const { data } = await fetchJson('/notes');
    state.sidebarNotes = data;
    state.gridNotes = data;
    renderSidebarNotes();
    renderNotesGrid();
    resetViewer('Chua mo trang nhat ky nao', 'Nhan vao mot trang o menu ben trai hoac trong luoi de mo cua so noi dung rieng.', false);
  }

  async function loadTrashNotes() {
    state.mode = 'trash';
    state.selectedNoteId = null;
    state.sidebarExpanded = false;
    closeNoteViewModal();
    noteSearchInput.value = '';
    setActiveMode('trash');
    mainSectionTitle.textContent = 'Thung rac';
    dashboardHint.textContent = 'Cac trang nhat ky da xoa se duoc luu trong thung rac toi da 30 ngay.';
    const { data } = await fetchJson('/notes/trash/list');
    state.sidebarNotes = data;
    state.gridNotes = data;
    renderSidebarNotes();
    renderNotesGrid();
    if (!data.length) {
      resetViewer('Thung rac', 'Chua co trang nhat ky nao trong thung rac.', true);
    } else {
      resetViewer('Thung rac', 'Chon mot trang nhat ky da xoa de khoi phuc hoac xoa vinh vien.', true);
    }
  }

  async function runSearch() {
    const query = noteSearchInput.value.trim();
    if (!query) {
      loadMyNotes();
      return;
    }

    state.mode = 'search';
    state.selectedNoteId = null;
    state.sidebarExpanded = false;
    closeNoteViewModal();
    setActiveMode('notes');
    mainSectionTitle.textContent = 'Trang nhat ky cua toi';
    dashboardHint.textContent = `Dang tim theo tieu de: "${query}"`;
    const { data } = await fetchJson(`/notes?q=${encodeURIComponent(query)}`);
    state.sidebarNotes = data;
    state.gridNotes = data;
    renderSidebarNotes();
    renderNotesGrid();
    if (!data.length) {
      resetViewer('Trang nhat ky cua toi', 'Khong tim thay trang nhat ky phu hop nao.', false);
    } else {
      resetViewer('Trang nhat ky cua toi', 'Nhan vao mot trang de mo cua so noi dung rieng.', false);
    }
  }

  function focusEditor() {
    noteContentInput.focus();
  }

  function getEditorSecurityPayload(noteId) {
    const password = notePasswordInput.value;
    const passwordConfirm = notePasswordConfirmInput.value;

    if (!noteId) {
      if (!password || !passwordConfirm) {
        return { error: 'Vui long nhap va xac nhan mat khau cho trang nhat ky moi.' };
      }
      if (password !== passwordConfirm) {
        return { error: 'Mat khau trang nhat ky nhap lai chua khop.' };
      }
      return { notePassword: password };
    }

    const note = state.viewingNote;
    const currentPassword = state.unlockedPasswords[noteId];

    if (password || passwordConfirm) {
      if (password !== passwordConfirm) {
        return { error: 'Mat khau moi cua trang nhat ky nhap lai chua khop.' };
      }
      if (note?.is_locked) {
        if (!currentPassword) {
          return { error: 'Ban can mo khoa trang nhat ky truoc khi doi mat khau.' };
        }
        return {
          currentNotePassword: currentPassword,
          newNotePassword: password
        };
      }
      return { newNotePassword: password };
    }

    if (note?.is_locked) {
      if (!currentPassword) {
        return { error: 'Ban can mo khoa trang nhat ky truoc khi luu thay doi.' };
      }
      return { currentNotePassword: currentPassword };
    }

    return {};
  }

  noteTitleInput.oninput = saveCurrentDraft;
  noteContentInput.oninput = saveCurrentDraft;

  document.querySelectorAll('.toolbar-btn[data-command]').forEach(button => {
    button.onclick = () => {
      focusEditor();
      document.execCommand(button.dataset.command, false, null);
      saveCurrentDraft();
    };
  });

  noteTextColorInput.oninput = event => {
    focusEditor();
    document.execCommand('foreColor', false, event.target.value);
    saveCurrentDraft();
  };

  noteFontSizeSelect.onchange = event => {
    focusEditor();
    document.execCommand('fontSize', false, event.target.value);
    saveCurrentDraft();
  };

  dashboardUserToggle.onclick = event => {
    event.stopPropagation();
    dashboardUserDropdown.classList.toggle('hidden');
  };

  openSettingsBtn.onclick = () => {
    dashboardUserDropdown.classList.add('hidden');
    openSettingsModal();
  };

  dashboardLogoutBtn.onclick = () => logout('/');
  switchAccountBtn.onclick = () => logout('/login.html');

  settingsForm.onsubmit = async event => {
    event.preventDefault();
    const { response, data } = await postJson('/auth/profile', {
      fullName: settingsFullNameInput.value.trim(),
      birthDate: settingsBirthDateInput.value,
      gender: settingsGenderInput.value
    });
    setMessage(data.message, !response.ok, 'settingsMsg');
    if (response.ok) {
      await loadCurrentUser();
    }
  };

  requestDeleteAccountForm.onsubmit = async event => {
    event.preventDefault();
    const { response, data } = await postJson('/auth/request-account-deletion', {
      confirmDelete: deleteAccountConfirmInput.value === 'yes',
      password: deleteAccountPasswordInput.value
    });
    setMessage(data.message, !response.ok, 'settingsMsg');
  };

  confirmDeleteAccountForm.onsubmit = async event => {
    event.preventDefault();
    const { response, data } = await postJson('/auth/confirm-account-deletion', {
      otp: deleteAccountOtpInput.value.trim()
    });
    setMessage(data.message, !response.ok, 'settingsMsg');
    if (response.ok) {
      setTimeout(() => {
        location.href = '/login.html';
      }, 1200);
    }
  };

  document.getElementById('openCreateNoteBtn').onclick = () => openNoteModal();
  document.getElementById('closeNoteModalBtn').onclick = () => closeNoteModal(true);
  document.getElementById('closeNoteViewModalBtn').onclick = closeNoteViewModal;
  closeSettingsModalBtn.onclick = closeSettingsModal;
  toggleSidebarNotesBtn.onclick = () => {
    state.sidebarExpanded = !state.sidebarExpanded;
    renderSidebarNotes();
  };
  showMyNotesBtn.onclick = () => loadMyNotes();
  showTrashBtn.onclick = () => loadTrashNotes();
  document.getElementById('noteSearchBtn').onclick = runSearch;
  noteSearchInput.onkeydown = event => {
    if (event.key === 'Enter') {
      event.preventDefault();
      runSearch();
    }
  };

  noteUnlockBtn.onclick = () => unlockCurrentNote(noteUnlockPasswordInput.value);
  noteUnlockPasswordInput.onkeydown = event => {
    if (event.key === 'Enter') {
      event.preventDefault();
      unlockCurrentNote(noteUnlockPasswordInput.value);
    }
  };

  noteViewEditBtn.onclick = () => {
    if (!state.viewingNote?.content) {
      setMessage('Hay mo khoa trang nhat ky truoc khi chinh sua.', true, 'noteViewMsg');
      return;
    }
    closeNoteViewModal();
    openNoteModal(state.viewingNote);
  };

  noteViewTrashBtn.onclick = async () => {
    if (!state.viewingNote?.id) return;
    const noteId = state.viewingNote.id;
    const { response, data } = await fetchJson(`/notes/${noteId}`, { method: 'DELETE' });
    setMessage(data.message, !response.ok);
    if (response.ok) {
      delete state.unlockedPasswords[noteId];
      closeNoteViewModal();
      loadMyNotes();
    }
  };

  document.getElementById('noteEditorForm').onsubmit = async event => {
    event.preventDefault();
    const noteId = editingNoteId.value;
    const payload = {
      title: noteTitleInput.value.trim(),
      content: getEditorContentHtml()
    };

    if (!payload.title || !payload.content) {
      setMessage('Vui long nhap tieu de va noi dung.', true);
      return;
    }

    const securityPayload = getEditorSecurityPayload(noteId);
    if (securityPayload.error) {
      setMessage(securityPayload.error, true);
      return;
    }

    const url = noteId ? `/notes/${noteId}` : '/notes';
    const method = noteId ? 'PUT' : 'POST';
    const { response, data } = await fetchJson(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...payload, ...securityPayload })
    });

    setMessage(data.message, !response.ok);
    if (response.ok) {
      if (noteId && securityPayload.newNotePassword) {
        state.unlockedPasswords[noteId] = securityPayload.newNotePassword;
      }
      clearDraft(noteId);
      closeNoteModal(false);
      loadMyNotes();
    }
  };

  noteModal.onclick = event => {
    if (event.target === noteModal) closeNoteModal(true);
  };

  noteViewModal.onclick = event => {
    if (event.target === noteViewModal) closeNoteViewModal();
  };

  settingsModal.onclick = event => {
    if (event.target === settingsModal) closeSettingsModal();
  };

  document.addEventListener('click', event => {
    if (!dashboardUserDropdown.classList.contains('hidden') && !event.target.closest('.dashboard-user-menu')) {
      dashboardUserDropdown.classList.add('hidden');
    }
  });

  loadCurrentUser();
  loadMyNotes();
}
