// ---------- Ключи хранилищ ----------
const STORAGE_KEY = 'readingList';
const FILTER_KEY = 'readingListFilter';
const DRAFT_KEY = 'readingListDraft';

// ---------- Состояние ----------
let books = [];          // массив записей
let currentFilter = 'all'; // all | unread | read

// ---------- DOM ----------
const form = document.getElementById('book-form');
const input = document.getElementById('book-input');
const list = document.getElementById('book-list');
const emptyMessage = document.getElementById('empty-message');
const warning = document.getElementById('warning');
const filterButtons = document.querySelectorAll('.filter-btn');

// ---------- Утилиты ----------
function showWarning(message) {
  warning.textContent = message;
  warning.classList.remove('hidden');
}

function hideWarning() {
  warning.textContent = '';
  warning.classList.add('hidden');
}

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

// Проверка корректности одной записи
function isValidBook(book) {
  return (
    book !== null &&
    typeof book === 'object' &&
    typeof book.id === 'string' && book.id.length > 0 &&
    typeof book.title === 'string' && book.title.trim().length > 0 &&
    (book.status === 'read' || book.status === 'unread')
  );
}

// ---------- Сохранение / загрузка ----------
function saveBooks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(books));
  } catch (error) {
    showWarning('Не удалось сохранить список в localStorage. Работаем в памяти.');
    console.error(error);
  }
}

function saveFilter() {
  try {
    localStorage.setItem(FILTER_KEY, currentFilter);
  } catch (error) {
    showWarning('Не удалось сохранить выбранный фильтр.');
    console.error(error);
  }
}

function loadBooks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return; // нет данных — пустой список

    const parsed = JSON.parse(raw);

    if (!Array.isArray(parsed) || !parsed.every(isValidBook)) {
      throw new Error('Некорректный формат списка');
    }

    books = parsed;
  } catch (error) {
    console.error(error);
    books = [];
    showWarning('Сохранённый список повреждён. Открыт пустой список.');
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {
      console.error(e);
    }
  }
}

function loadFilter() {
  try {
    const saved = localStorage.getItem(FILTER_KEY);
    if (saved === 'all' || saved === 'unread' || saved === 'read') {
      currentFilter = saved;
    } else {
      currentFilter = 'all';
    }
  } catch (error) {
    console.error(error);
    currentFilter = 'all';
  }
}

// ---------- Черновик ----------
function saveDraft() {
  try {
    const value = input.value;
    if (value.length > 0) {
      sessionStorage.setItem(DRAFT_KEY, value);
    } else {
      sessionStorage.removeItem(DRAFT_KEY);
    }
  } catch (error) {
    console.error(error);
  }
}

function restoreDraft() {
  try {
    const draft = sessionStorage.getItem(DRAFT_KEY);
    if (draft !== null) {
      input.value = draft;
    }
  } catch (error) {
    console.error(error);
  }
}

function clearDraft() {
  try {
    sessionStorage.removeItem(DRAFT_KEY);
  } catch (error) {
    console.error(error);
  }
}

// ---------- Отрисовка ----------
function getFilteredBooks() {
  if (currentFilter === 'read') {
    return books.filter((b) => b.status === 'read');
  }
  if (currentFilter === 'unread') {
    return books.filter((b) => b.status === 'unread');
  }
  return books;
}

function renderFilters() {
  filterButtons.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.filter === currentFilter);
  });
}

function renderBooks() {
  list.innerHTML = '';

  const visible = getFilteredBooks();

  if (visible.length === 0) {
    emptyMessage.classList.remove('hidden');
  } else {
    emptyMessage.classList.add('hidden');
  }

  visible.forEach((book) => {
    const li = document.createElement('li');
    li.className = 'book-item' + (book.status === 'read' ? ' read' : '');
    li.dataset.id = book.id;

    const title = document.createElement('span');
    title.className = 'book-title';
    title.textContent = book.title; // через textContent

    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.textContent = book.status === 'read' ? 'К прочтению' : 'Прочитано';
    toggleBtn.addEventListener('click', () => toggleStatus(book.id));

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.textContent = 'Удалить';
    deleteBtn.addEventListener('click', () => deleteBook(book.id));

    li.append(title, toggleBtn, deleteBtn);
    list.appendChild(li);
  });
}

function render() {
  renderFilters();
  renderBooks();
}

// ---------- Действия ----------
function addBook(rawTitle) {
  const title = rawTitle.trim();

  if (title.length === 0) {
    return; // пустой ввод отклоняем
  }

  const book = {
    id: generateId(),
    title,
    status: 'unread',
  };

  books.push(book);
  saveBooks();
  clearDraft();
  input.value = '';
  render();
}

function toggleStatus(id) {
  const book = books.find((b) => b.id === id);
  if (!book) return;

  book.status = book.status === 'read' ? 'unread' : 'read';
  saveBooks();
  render();
}

function deleteBook(id) {
  books = books.filter((b) => b.id !== id);
  saveBooks();
  render();
}

function setFilter(filter) {
  if (filter !== 'all' && filter !== 'unread' && filter !== 'read') return;
  currentFilter = filter;
  saveFilter();
  render();
}

// ---------- События ----------
form.addEventListener('submit', (event) => {
  event.preventDefault();
  addBook(input.value);
});

input.addEventListener('input', saveDraft);

filterButtons.forEach((btn) => {
  btn.addEventListener('click', () => setFilter(btn.dataset.filter));
});

// ---------- Инициализация ----------
function init() {
  loadFilter();
  loadBooks();
  restoreDraft();
  render();
}

init();