import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const STORAGE_KEYS = {
  url: 'todo-supabase-url',
  anonKey: 'todo-supabase-anon-key',
};

const state = {
  supabase: null,
  todos: [],
  sort: 'desc',
  hideCompleted: false,
  loading: false,
};

const elements = {
  configForm: document.querySelector('#configForm'),
  supabaseUrl: document.querySelector('#supabaseUrl'),
  supabaseAnonKey: document.querySelector('#supabaseAnonKey'),
  clearConfigButton: document.querySelector('#clearConfigButton'),
  connectionBadge: document.querySelector('#connectionBadge'),
  loadingIndicator: document.querySelector('#loadingIndicator'),
  todoForm: document.querySelector('#todoForm'),
  todoInput: document.querySelector('#todoInput'),
  sortSelect: document.querySelector('#sortSelect'),
  hideCompletedCheckbox: document.querySelector('#hideCompletedCheckbox'),
  activeList: document.querySelector('#activeList'),
  completedList: document.querySelector('#completedList'),
  activeEmpty: document.querySelector('#activeEmpty'),
  completedEmpty: document.querySelector('#completedEmpty'),
  activeCount: document.querySelector('#activeCount'),
  completedCount: document.querySelector('#completedCount'),
  statusMessage: document.querySelector('#statusMessage'),
  refreshButton: document.querySelector('#refreshButton'),
  template: document.querySelector('#todoItemTemplate'),
};

init();

function init() {
  loadSavedConfig();
  bindEvents();
  updateConnectionBadge();
  renderTodos();

  if (hasSupabaseConfig()) {
    connectSupabase();
  } else {
    setStatus('Supabase URLとAnon Keyを設定すると利用できます。');
  }
}

function bindEvents() {
  elements.configForm.addEventListener('submit', handleSaveConfig);
  elements.clearConfigButton.addEventListener('click', clearConfig);
  elements.todoForm.addEventListener('submit', handleCreateTodo);
  elements.sortSelect.addEventListener('change', (event) => {
    state.sort = event.target.value;
    renderTodos();
  });
  elements.hideCompletedCheckbox.addEventListener('change', (event) => {
    state.hideCompleted = event.target.checked;
    renderTodos();
  });
  elements.refreshButton.addEventListener('click', fetchTodos);
}

function loadSavedConfig() {
  elements.supabaseUrl.value = localStorage.getItem(STORAGE_KEYS.url) ?? '';
  elements.supabaseAnonKey.value = localStorage.getItem(STORAGE_KEYS.anonKey) ?? '';
}

function hasSupabaseConfig() {
  return Boolean(elements.supabaseUrl.value.trim() && elements.supabaseAnonKey.value.trim());
}

function connectSupabase() {
  try {
    state.supabase = createClient(elements.supabaseUrl.value.trim(), elements.supabaseAnonKey.value.trim());
    updateConnectionBadge(true);
    setStatus('Supabaseに接続しました。タスクを読み込みます。');
    fetchTodos();
  } catch (error) {
    state.supabase = null;
    updateConnectionBadge(false);
    setStatus(`接続設定の初期化に失敗しました: ${error.message}`, true);
  }
}

function handleSaveConfig(event) {
  event.preventDefault();

  const url = elements.supabaseUrl.value.trim();
  const anonKey = elements.supabaseAnonKey.value.trim();

  if (!url || !anonKey) {
    setStatus('Supabase URLとAnon Keyの両方を入力してください。', true);
    return;
  }

  localStorage.setItem(STORAGE_KEYS.url, url);
  localStorage.setItem(STORAGE_KEYS.anonKey, anonKey);
  connectSupabase();
}

function clearConfig() {
  localStorage.removeItem(STORAGE_KEYS.url);
  localStorage.removeItem(STORAGE_KEYS.anonKey);
  elements.supabaseUrl.value = '';
  elements.supabaseAnonKey.value = '';
  state.supabase = null;
  state.todos = [];
  updateConnectionBadge(false);
  renderTodos();
  setStatus('接続設定をクリアしました。');
}

async function handleCreateTodo(event) {
  event.preventDefault();

  if (!ensureConnected()) {
    return;
  }

  const title = elements.todoInput.value.trim();
  if (!title) {
    setStatus('タスク内容を入力してください。', true);
    return;
  }

  setLoading(true, '保存中');
  const { error } = await state.supabase.from('todos').insert({ title, is_completed: false });
  setLoading(false);

  if (error) {
    setStatus(`タスク追加に失敗しました: ${error.message}`, true);
    return;
  }

  elements.todoInput.value = '';
  setStatus('タスクを追加しました。');
  fetchTodos();
}

async function fetchTodos() {
  if (!ensureConnected(false)) {
    return;
  }

  setLoading(true, '読込中');
  const ascending = state.sort === 'asc';
  const { data, error } = await state.supabase
    .from('todos')
    .select('id, title, is_completed, created_at')
    .order('created_at', { ascending });
  setLoading(false);

  if (error) {
    setStatus(`タスク取得に失敗しました: ${error.message}`, true);
    return;
  }

  state.todos = data ?? [];
  renderTodos();
  setStatus('タスク一覧を更新しました。');
}

async function toggleTodo(id, isCompleted) {
  if (!ensureConnected()) {
    return;
  }

  setLoading(true, '更新中');
  const { error } = await state.supabase.from('todos').update({ is_completed: isCompleted }).eq('id', id);
  setLoading(false);

  if (error) {
    setStatus(`完了状態の更新に失敗しました: ${error.message}`, true);
    return;
  }

  state.todos = state.todos.map((todo) => (todo.id === id ? { ...todo, is_completed: isCompleted } : todo));
  renderTodos();
  setStatus('完了状態を更新しました。');
}

async function updateTodoTitle(id, title) {
  if (!ensureConnected()) {
    return false;
  }

  setLoading(true, '保存中');
  const { error } = await state.supabase.from('todos').update({ title }).eq('id', id);
  setLoading(false);

  if (error) {
    setStatus(`タスク編集に失敗しました: ${error.message}`, true);
    return false;
  }

  state.todos = state.todos.map((todo) => (todo.id === id ? { ...todo, title } : todo));
  renderTodos();
  setStatus('タスクを編集しました。');
  return true;
}

async function deleteTodo(id) {
  if (!ensureConnected()) {
    return;
  }

  setLoading(true, '削除中');
  const { error } = await state.supabase.from('todos').delete().eq('id', id);
  setLoading(false);

  if (error) {
    setStatus(`タスク削除に失敗しました: ${error.message}`, true);
    return;
  }

  state.todos = state.todos.filter((todo) => todo.id !== id);
  renderTodos();
  setStatus('タスクを削除しました。');
}

function renderTodos() {
  const visibleTodos = [...state.todos].sort((a, b) => {
    const left = new Date(a.created_at ?? 0).getTime();
    const right = new Date(b.created_at ?? 0).getTime();
    return state.sort === 'asc' ? left - right : right - left;
  });
  const filteredTodos = state.hideCompleted ? visibleTodos.filter((todo) => !todo.is_completed) : visibleTodos;
  const activeTodos = filteredTodos.filter((todo) => !todo.is_completed);
  const completedTodos = filteredTodos.filter((todo) => todo.is_completed);

  renderList(elements.activeList, activeTodos);
  renderList(elements.completedList, completedTodos);

  elements.activeCount.textContent = `${activeTodos.length}件`;
  elements.completedCount.textContent = `${completedTodos.length}件`;
  elements.activeEmpty.classList.toggle('hidden', activeTodos.length > 0);
  elements.completedEmpty.classList.toggle('hidden', completedTodos.length > 0 || state.hideCompleted);
}

function renderList(container, todos) {
  container.innerHTML = '';

  todos.forEach((todo) => {
    const fragment = elements.template.content.cloneNode(true);
    const item = fragment.querySelector('.todo-item');
    const checkbox = fragment.querySelector('.toggle-complete');
    const title = fragment.querySelector('.todo-title');
    const editButton = fragment.querySelector('.edit-button');
    const saveButton = fragment.querySelector('.save-button');
    const deleteButton = fragment.querySelector('.delete-button');

    item.dataset.id = todo.id;
    item.classList.toggle('completed', todo.is_completed);
    checkbox.checked = todo.is_completed;
    title.textContent = todo.title;

    checkbox.addEventListener('change', (event) => toggleTodo(todo.id, event.target.checked));
    editButton.addEventListener('click', () => startEditing(item, todo));
    saveButton.addEventListener('click', () => saveEditing(item, todo.id));
    deleteButton.addEventListener('click', () => deleteTodo(todo.id));

    container.appendChild(fragment);
  });
}

function startEditing(item, todo) {
  const titleElement = item.querySelector('.todo-title');
  const editButton = item.querySelector('.edit-button');
  const saveButton = item.querySelector('.save-button');

  const input = document.createElement('input');
  input.type = 'text';
  input.maxLength = 120;
  input.value = todo.title;
  input.className = 'todo-title-input';

  titleElement.replaceWith(input);
  editButton.classList.add('hidden');
  saveButton.classList.remove('hidden');
  input.focus();
  input.select();
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      saveEditing(item, todo.id);
    }
  });
}

async function saveEditing(item, id) {
  const input = item.querySelector('.todo-title-input');
  if (!input) {
    return;
  }

  const nextTitle = input.value.trim();
  if (!nextTitle) {
    setStatus('空のタイトルにはできません。', true);
    input.focus();
    return;
  }

  await updateTodoTitle(id, nextTitle);
}

function ensureConnected(showMessage = true) {
  if (state.supabase) {
    return true;
  }

  if (showMessage) {
    setStatus('先にSupabase接続設定を保存してください。', true);
  }
  return false;
}

function updateConnectionBadge(isConnected = Boolean(state.supabase)) {
  elements.connectionBadge.textContent = isConnected ? '接続済み' : '未接続';
  elements.connectionBadge.className = `badge ${isConnected ? 'badge-success' : 'badge-muted'}`;
}

function setLoading(isLoading, label = '待機中') {
  state.loading = isLoading;
  elements.loadingIndicator.textContent = isLoading ? label : '待機中';
  elements.loadingIndicator.className = `badge ${isLoading ? 'badge-loading' : 'badge-muted'}`;
}

function setStatus(message, isError = false) {
  elements.statusMessage.textContent = message;
  elements.statusMessage.style.color = isError ? 'var(--danger)' : 'var(--muted)';
}
