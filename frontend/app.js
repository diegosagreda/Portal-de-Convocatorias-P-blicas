const API_BASE_URL = window.location.protocol === 'http:' || window.location.protocol === 'https:'
  ? `${window.location.origin}/api`
  : 'http://localhost:3000/api';

const ROUTES = Object.freeze({
  login: '/login',
  signup: '/signup',
  dashboard: '/dashboard',
});

const STORAGE_KEYS = Object.freeze({
  token: 'portalConvocatorias.token',
  user: 'portalConvocatorias.user',
});

const state = {
  token: localStorage.getItem(STORAGE_KEYS.token),
  user: readStoredUser(),
  results: [],
  bookmarks: [],
  savedSearches: [],
  loading: false,
  route: window.location.pathname,
};

const elements = {
  globalMessage: document.querySelector('#globalMessage'),
  logoutButton: document.querySelector('#logoutButton'),
  routeViews: Array.from(document.querySelectorAll('[data-route]')),
  navLinks: Array.from(document.querySelectorAll('[data-link]')),
  publicLinks: Array.from(document.querySelectorAll('[data-public-link]')),
  privateLinks: Array.from(document.querySelectorAll('[data-private-link]')),
  registerForm: document.querySelector('#registerForm'),
  loginForm: document.querySelector('#loginForm'),
  searchForm: document.querySelector('#searchForm'),
  clearSearchButton: document.querySelector('#clearSearchButton'),
  saveSearchButton: document.querySelector('#saveSearchButton'),
  refreshBookmarksButton: document.querySelector('#refreshBookmarksButton'),
  refreshSavedSearchesButton: document.querySelector('#refreshSavedSearchesButton'),
  profileInitials: document.querySelector('#profileInitials'),
  profileName: document.querySelector('#profileName'),
  profileEmail: document.querySelector('#profileEmail'),
  profileId: document.querySelector('#profileId'),
  resultsList: document.querySelector('#resultsList'),
  bookmarksList: document.querySelector('#bookmarksList'),
  savedSearchesList: document.querySelector('#savedSearchesList'),
  loadingIndicator: document.querySelector('#loadingIndicator'),
  resultsMetric: document.querySelector('#resultsMetric'),
  bookmarksMetric: document.querySelector('#bookmarksMetric'),
  resultCardTemplate: document.querySelector('#resultCardTemplate'),
  filters: {
    q: document.querySelector('#filterQ'),
    entidad: document.querySelector('#filterEntidad'),
    estado: document.querySelector('#filterEstado'),
    fechaDesde: document.querySelector('#filterFechaDesde'),
    fechaHasta: document.querySelector('#filterFechaHasta'),
    limit: document.querySelector('#filterLimit'),
  },
};

function readStoredUser() {
  const raw = localStorage.getItem(STORAGE_KEYS.user);
  if (!raw) return null;

  try {
    return JSON.parse(raw);
  } catch (_error) {
    localStorage.removeItem(STORAGE_KEYS.user);
    return null;
  }
}

function isAuthenticated() {
  return Boolean(state.token);
}

function navigate(path, { replace = false } = {}) {
  if (window.location.pathname !== path) {
    const method = replace ? 'replaceState' : 'pushState';
    window.history[method]({}, '', path);
  }
  renderRoute();
}

function resolveRoute() {
  const path = window.location.pathname;

  if (path === '/' || path === '') {
    return isAuthenticated() ? ROUTES.dashboard : ROUTES.login;
  }

  if (![ROUTES.login, ROUTES.signup, ROUTES.dashboard].includes(path)) {
    return isAuthenticated() ? ROUTES.dashboard : ROUTES.login;
  }

  if (path === ROUTES.dashboard && !isAuthenticated()) {
    return ROUTES.login;
  }

  if ((path === ROUTES.login || path === ROUTES.signup) && isAuthenticated()) {
    return ROUTES.dashboard;
  }

  return path;
}

function renderRoute() {
  const route = resolveRoute();
  state.route = route;

  if (window.location.pathname !== route) {
    window.history.replaceState({}, '', route);
  }

  elements.routeViews.forEach((view) => {
    view.hidden = view.dataset.route !== route;
  });

  elements.navLinks.forEach((link) => {
    const href = link.getAttribute('href');
    link.classList.toggle('active', href === route);
  });

  renderSessionChrome();

  if (route === ROUTES.dashboard) {
    renderResults();
    renderBookmarks();
    renderSavedSearches();
  }
}

function setSession({ token, user }) {
  state.token = token;
  state.user = user;
  localStorage.setItem(STORAGE_KEYS.token, token);
  localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(user));
  renderSessionChrome();
}

function clearSession() {
  state.token = null;
  state.user = null;
  state.results = [];
  state.bookmarks = [];
  state.savedSearches = [];
  localStorage.removeItem(STORAGE_KEYS.token);
  localStorage.removeItem(STORAGE_KEYS.user);
  renderSessionChrome();
  renderResults();
  renderBookmarks();
  renderSavedSearches();
}

function renderSessionChrome() {
  const loggedIn = isAuthenticated();

  elements.publicLinks.forEach((item) => {
    item.hidden = loggedIn;
  });

  elements.privateLinks.forEach((item) => {
    item.hidden = !loggedIn;
  });

  elements.resultsMetric.textContent = String(state.results.length);
  elements.bookmarksMetric.textContent = String(state.bookmarks.length);

  if (loggedIn && state.user) {
    elements.profileName.textContent = state.user.name || 'Usuario';
    elements.profileEmail.textContent = state.user.email || 'Sin email';
    elements.profileId.textContent = state.user.id || '—';
    elements.profileInitials.textContent = initialsFor(state.user.name || state.user.email || 'PC');
  }
}

function initialsFor(value) {
  return String(value)
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('') || 'PC';
}

function showMessage(message, type = 'info') {
  elements.globalMessage.textContent = message;
  elements.globalMessage.className = `notice ${type}`;
  elements.globalMessage.hidden = false;

  window.clearTimeout(showMessage.timeoutId);
  showMessage.timeoutId = window.setTimeout(() => {
    elements.globalMessage.hidden = true;
  }, 6500);
}

function setLoading(isLoading, label = 'Cargando…') {
  state.loading = isLoading;
  if (elements.loadingIndicator) {
    elements.loadingIndicator.textContent = label;
    elements.loadingIndicator.hidden = !isLoading;
  }

  document.querySelectorAll('button').forEach((button) => {
    button.disabled = isLoading && button.type === 'submit';
  });
}

async function apiRequest(path, options = {}) {
  const headers = new Headers(options.headers || {});

  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (state.token) {
    headers.set('Authorization', `Bearer ${state.token}`);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 204) return null;

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const message = payload?.error?.message || `Error HTTP ${response.status}`;
    const error = new Error(message);
    error.status = response.status;
    error.payload = payload;
    throw error;
  }

  return payload;
}

function getFormPayload(form) {
  return Object.fromEntries(new FormData(form).entries());
}

function getSearchFilters() {
  const filters = {};

  Object.entries(elements.filters).forEach(([key, input]) => {
    const value = input.value.trim();
    if (value) filters[key] = value;
  });

  return filters;
}

function applySearchFilters(filters = {}) {
  Object.entries(elements.filters).forEach(([key, input]) => {
    input.value = filters[key] || '';
  });

  if (!elements.filters.limit.value) {
    elements.filters.limit.value = '10';
  }
}

function buildSearchQuery(filters) {
  const params = new URLSearchParams();

  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      params.set(key, String(value).trim());
    }
  });

  return params.toString();
}

function formatDate(value) {
  if (!value) return 'Sin fecha';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat('es-CO', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  }).format(date);
}

function formatCurrency(value) {
  if (value === null || value === undefined || value === '') return 'Sin valor';
  const amount = Number(value);
  if (!Number.isFinite(amount)) return String(value);

  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(amount);
}

function safeText(value, fallback = 'No disponible') {
  if (value === null || value === undefined || value === '') return fallback;
  return String(value);
}

function normalizeForBookmark(convocatoria) {
  return {
    externalId: safeText(convocatoria.id, ''),
    title: convocatoria.title || null,
    entityName: convocatoria.entity || null,
    status: convocatoria.status || null,
    processDate: convocatoria.publicationDate || null,
    amount: convocatoria.amount,
    sourceUrl: convocatoria.url || null,
    raw: convocatoria.raw || convocatoria,
  };
}

function renderResults() {
  elements.resultsMetric.textContent = String(state.results.length);
  elements.resultsList.innerHTML = '';

  if (!state.results.length) {
    elements.resultsList.className = 'results-list empty-state';
    elements.resultsList.textContent = 'Ejecuta una búsqueda para ver resultados.';
    return;
  }

  elements.resultsList.className = 'results-list';

  state.results.forEach((item) => {
    const fragment = elements.resultCardTemplate.content.cloneNode(true);
    const card = fragment.querySelector('.result-card');
    const title = fragment.querySelector('.result-title');
    const status = fragment.querySelector('.result-status');
    const date = fragment.querySelector('.result-date');
    const entity = fragment.querySelector('.result-entity');
    const amount = fragment.querySelector('.result-amount');
    const id = fragment.querySelector('.result-id');
    const link = fragment.querySelector('.result-link');
    const bookmarkButton = fragment.querySelector('.bookmark-button');

    title.textContent = safeText(item.title, 'Convocatoria sin título');
    status.textContent = safeText(item.status, 'Sin estado');
    date.textContent = formatDate(item.publicationDate);
    entity.textContent = safeText(item.entity, 'Entidad no disponible');
    amount.textContent = formatCurrency(item.amount);
    id.textContent = safeText(item.id, 'Sin ID');

    if (item.url) {
      link.href = item.url;
    } else {
      link.removeAttribute('href');
      link.setAttribute('aria-disabled', 'true');
      link.textContent = 'Sin fuente';
    }

    bookmarkButton.addEventListener('click', () => saveBookmark(item));
    card.dataset.externalId = item.id || '';
    elements.resultsList.appendChild(fragment);
  });
}

function renderBookmarks() {
  elements.bookmarksMetric.textContent = String(state.bookmarks.length);
  elements.bookmarksList.innerHTML = '';

  if (!state.bookmarks.length) {
    elements.bookmarksList.className = 'compact-list empty-state';
    elements.bookmarksList.textContent = 'No hay bookmarks todavía.';
    return;
  }

  elements.bookmarksList.className = 'compact-list';

  state.bookmarks.forEach((bookmark) => {
    const item = document.createElement('article');
    item.className = 'saved-item';

    const title = document.createElement('strong');
    title.textContent = safeText(bookmark.title, 'Convocatoria sin título');

    const summary = document.createElement('p');
    summary.textContent = `${safeText(bookmark.entityName, 'Entidad no disponible')} · ${safeText(bookmark.status, 'Sin estado')} · ${formatCurrency(bookmark.amount)}`;

    const actions = document.createElement('div');
    actions.className = 'saved-actions';

    if (bookmark.sourceUrl) {
      const link = document.createElement('a');
      link.className = 'button button-ghost button-small';
      link.href = bookmark.sourceUrl;
      link.target = '_blank';
      link.rel = 'noreferrer';
      link.textContent = 'Ver fuente';
      actions.appendChild(link);
    }

    const removeButton = document.createElement('button');
    removeButton.className = 'button button-ghost button-small';
    removeButton.type = 'button';
    removeButton.textContent = 'Eliminar';
    removeButton.addEventListener('click', () => deleteBookmark(bookmark.id));
    actions.appendChild(removeButton);

    item.append(title, summary, actions);
    elements.bookmarksList.appendChild(item);
  });
}

function renderSavedSearches() {
  elements.savedSearchesList.innerHTML = '';

  if (!state.savedSearches.length) {
    elements.savedSearchesList.className = 'compact-list empty-state';
    elements.savedSearchesList.textContent = 'No hay búsquedas guardadas todavía.';
    return;
  }

  elements.savedSearchesList.className = 'compact-list';

  state.savedSearches.forEach((savedSearch) => {
    const item = document.createElement('article');
    item.className = 'saved-item';

    const title = document.createElement('strong');
    title.textContent = savedSearch.name;

    const summary = document.createElement('p');
    const filterText = Object.entries(savedSearch.filters || {})
      .map(([key, value]) => `${key}: ${value}`)
      .join(' · ');
    summary.textContent = filterText || 'Sin filtros';

    const actions = document.createElement('div');
    actions.className = 'saved-actions';

    const applyButton = document.createElement('button');
    applyButton.className = 'button button-secondary button-small';
    applyButton.type = 'button';
    applyButton.textContent = 'Aplicar';
    applyButton.addEventListener('click', () => {
      applySearchFilters(savedSearch.filters);
      handleSearchSubmit();
    });

    const removeButton = document.createElement('button');
    removeButton.className = 'button button-ghost button-small';
    removeButton.type = 'button';
    removeButton.textContent = 'Eliminar';
    removeButton.addEventListener('click', () => deleteSavedSearch(savedSearch.id));

    actions.append(applyButton, removeButton);
    item.append(title, summary, actions);
    elements.savedSearchesList.appendChild(item);
  });
}

async function hydratePrivateData() {
  if (!isAuthenticated()) return;

  try {
    const [me, bookmarks, savedSearches] = await Promise.all([
      apiRequest('/auth/me'),
      apiRequest('/bookmarks'),
      apiRequest('/saved-searches'),
    ]);

    state.user = me.user;
    localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(me.user));
    state.bookmarks = bookmarks.data || [];
    state.savedSearches = savedSearches.data || [];
    renderSessionChrome();
    renderBookmarks();
    renderSavedSearches();
  } catch (error) {
    if (error.status === 401) {
      clearSession();
      navigate(ROUTES.login, { replace: true });
      showMessage('Tu sesión expiró. Inicia sesión nuevamente.', 'error');
      return;
    }
    showMessage(error.message, 'error');
  }
}

async function handleRegister(event) {
  event.preventDefault();
  const payload = getFormPayload(elements.registerForm);

  setLoading(true, 'Creando cuenta…');
  try {
    const response = await apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setSession(response);
    elements.registerForm.reset();
    showMessage('Cuenta creada. Entraste al dashboard.', 'success');
    navigate(ROUTES.dashboard, { replace: true });
    await hydratePrivateData();
  } catch (error) {
    showMessage(error.message, 'error');
  } finally {
    setLoading(false);
  }
}

async function handleLogin(event) {
  event.preventDefault();
  const payload = getFormPayload(elements.loginForm);

  setLoading(true, 'Iniciando sesión…');
  try {
    const response = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setSession(response);
    elements.loginForm.reset();
    showMessage('Sesión iniciada. Bienvenido al dashboard.', 'success');
    navigate(ROUTES.dashboard, { replace: true });
    await hydratePrivateData();
  } catch (error) {
    showMessage(error.message, 'error');
  } finally {
    setLoading(false);
  }
}

async function handleSearchSubmit(event) {
  event?.preventDefault();
  if (!isAuthenticated()) {
    navigate(ROUTES.login);
    showMessage('Debes iniciar sesión para buscar convocatorias.', 'error');
    return;
  }

  const filters = getSearchFilters();
  const query = buildSearchQuery(filters);

  setLoading(true, 'Consultando SECOP…');
  try {
    const response = await apiRequest(`/convocatorias/search?${query}`);
    state.results = response.data || [];
    renderResults();
    showMessage(`Consulta completada: ${state.results.length} resultado(s).`, 'success');
  } catch (error) {
    showMessage(error.message, 'error');
  } finally {
    setLoading(false);
  }
}

async function saveBookmark(convocatoria) {
  if (!convocatoria.id) {
    showMessage('La convocatoria no tiene ID y no puede guardarse.', 'error');
    return;
  }

  setLoading(true, 'Guardando bookmark…');
  try {
    await apiRequest('/bookmarks', {
      method: 'POST',
      body: JSON.stringify({ convocatoria: normalizeForBookmark(convocatoria) }),
    });
    showMessage('Convocatoria guardada como bookmark.', 'success');
    await refreshBookmarks();
  } catch (error) {
    showMessage(error.message, 'error');
  } finally {
    setLoading(false);
  }
}

async function refreshBookmarks() {
  if (!isAuthenticated()) return;
  const response = await apiRequest('/bookmarks');
  state.bookmarks = response.data || [];
  renderBookmarks();
  renderSessionChrome();
}

async function refreshSavedSearches() {
  if (!isAuthenticated()) return;
  const response = await apiRequest('/saved-searches');
  state.savedSearches = response.data || [];
  renderSavedSearches();
}

async function deleteBookmark(id) {
  setLoading(true, 'Eliminando bookmark…');
  try {
    await apiRequest(`/bookmarks/${id}`, { method: 'DELETE' });
    showMessage('Bookmark eliminado.', 'success');
    await refreshBookmarks();
  } catch (error) {
    showMessage(error.message, 'error');
  } finally {
    setLoading(false);
  }
}

async function saveCurrentSearch() {
  const filters = getSearchFilters();

  if (!Object.keys(filters).length) {
    showMessage('Agrega al menos un filtro antes de guardar la búsqueda.', 'error');
    return;
  }

  const suggestedName = [filters.q, filters.entidad, filters.estado]
    .filter(Boolean)
    .join(' · ') || 'Búsqueda SECOP';
  const name = window.prompt('Nombre para esta búsqueda', suggestedName);

  if (!name || !name.trim()) return;

  setLoading(true, 'Guardando búsqueda…');
  try {
    await apiRequest('/saved-searches', {
      method: 'POST',
      body: JSON.stringify({ name: name.trim(), filters }),
    });
    showMessage('Búsqueda guardada.', 'success');
    await refreshSavedSearches();
  } catch (error) {
    showMessage(error.message, 'error');
  } finally {
    setLoading(false);
  }
}

async function deleteSavedSearch(id) {
  setLoading(true, 'Eliminando búsqueda…');
  try {
    await apiRequest(`/saved-searches/${id}`, { method: 'DELETE' });
    showMessage('Búsqueda eliminada.', 'success');
    await refreshSavedSearches();
  } catch (error) {
    showMessage(error.message, 'error');
  } finally {
    setLoading(false);
  }
}

function clearSearchForm() {
  elements.searchForm.reset();
  elements.filters.limit.value = '10';
  state.results = [];
  renderResults();
}

function bindEvents() {
  elements.navLinks.forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      navigate(link.getAttribute('href'));
    });
  });

  window.addEventListener('popstate', renderRoute);

  elements.registerForm.addEventListener('submit', handleRegister);
  elements.loginForm.addEventListener('submit', handleLogin);
  elements.searchForm.addEventListener('submit', handleSearchSubmit);
  elements.logoutButton.addEventListener('click', () => {
    clearSession();
    navigate(ROUTES.login, { replace: true });
    showMessage('Sesión cerrada.', 'info');
  });
  elements.clearSearchButton.addEventListener('click', clearSearchForm);
  elements.saveSearchButton.addEventListener('click', saveCurrentSearch);
  elements.refreshBookmarksButton.addEventListener('click', async () => {
    try {
      await refreshBookmarks();
      showMessage('Bookmarks actualizados.', 'success');
    } catch (error) {
      showMessage(error.message, 'error');
    }
  });
  elements.refreshSavedSearchesButton.addEventListener('click', async () => {
    try {
      await refreshSavedSearches();
      showMessage('Búsquedas guardadas actualizadas.', 'success');
    } catch (error) {
      showMessage(error.message, 'error');
    }
  });
}

function init() {
  bindEvents();
  renderRoute();
  renderResults();
  renderBookmarks();
  renderSavedSearches();
  hydratePrivateData();
}

init();
