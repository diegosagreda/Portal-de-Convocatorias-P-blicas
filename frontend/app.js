const API_BASE_URL = window.location.protocol === 'http:' || window.location.protocol === 'https:'
  ? `${window.location.origin}/api`
  : 'http://localhost:3000/api';

const COLOMBIA_API_BASE_URL = 'https://api-colombia.com/api/v1';

const ROUTES = Object.freeze({
  login: '/login',
  signup: '/signup',
  dashboard: '/dashboard',
});

const STORAGE_KEYS = Object.freeze({
  token: 'portalConvocatorias.token',
  user: 'portalConvocatorias.user',
  theme: 'portalConvocatorias.theme',
});

const SIDE_PAGE_SIZE = 5;

const state = {
  token: localStorage.getItem(STORAGE_KEYS.token),
  user: readStoredUser(),
  theme: readStoredTheme(),
  results: [],
  resultsPage: 1,
  resultsPerPage: 10,
  resultsHasNextPage: false,
  searchFilters: {},
  bookmarks: [],
  bookmarksPage: 1,
  savedSearches: [],
  savedSearchesPage: 1,
  loading: false,
  route: window.location.pathname,
  departments: [],
  citiesByDepartmentId: new Map(),
};

const FALLBACK_DEPARTMENTS = [
  'Amazonas',
  'Antioquia',
  'Arauca',
  'Atlántico',
  'Bolívar',
  'Boyacá',
  'Caldas',
  'Caquetá',
  'Casanare',
  'Cauca',
  'Cesar',
  'Chocó',
  'Córdoba',
  'Cundinamarca',
  'Guainía',
  'Guaviare',
  'Huila',
  'La Guajira',
  'Magdalena',
  'Meta',
  'Nariño',
  'Norte de Santander',
  'Putumayo',
  'Quindío',
  'Risaralda',
  'San Andrés, Providencia y Santa Catalina',
  'Santander',
  'Sucre',
  'Tolima',
  'Valle del Cauca',
  'Vaupés',
  'Vichada',
];

const elements = {
  globalMessage: document.querySelector('#globalMessage'),
  logoutButton: document.querySelector('#logoutButton'),
  userMenu: document.querySelector('.user-menu'),
  themeToggleButton: document.querySelector('#themeToggleButton'),
  themeToggleIcon: document.querySelector('.theme-toggle-icon'),
  routeViews: Array.from(document.querySelectorAll('[data-route]')),
  navLinks: Array.from(document.querySelectorAll('[data-link]')),
  publicLinks: Array.from(document.querySelectorAll('[data-public-link]')),
  privateLinks: Array.from(document.querySelectorAll('[data-private-link]')),
  passwordToggleButtons: Array.from(document.querySelectorAll('[data-password-toggle]')),
  registerForm: document.querySelector('#registerForm'),
  loginForm: document.querySelector('#loginForm'),
  searchForm: document.querySelector('#searchForm'),
  searchButton: document.querySelector('#searchButton'),
  searchButtonLabel: document.querySelector('#searchButton .button-label'),
  searchButtonLoader: document.querySelector('#searchButton .button-loader'),
  clearSearchButton: document.querySelector('#clearSearchButton'),
  saveSearchButton: document.querySelector('#saveSearchButton'),
  exportCsvButton: document.querySelector('#exportCsvButton'),
  exportPdfButton: document.querySelector('#exportPdfButton'),
  profileInitials: document.querySelector('#profileInitials'),
  profileName: document.querySelector('#profileName'),
  profileEmail: document.querySelector('#profileEmail'),
  profileId: document.querySelector('#profileId'),
  resultsList: document.querySelector('#resultsList'),
  paginationControls: document.querySelector('#paginationControls'),
  bookmarksList: document.querySelector('#bookmarksList'),
  savedSearchesList: document.querySelector('#savedSearchesList'),
  bookmarksCountBadge: document.querySelector('#bookmarksCountBadge'),
  savedSearchesCountBadge: document.querySelector('#savedSearchesCountBadge'),
  resultCardTemplate: document.querySelector('#resultCardTemplate'),
  filters: {
    q: document.querySelector('#filterQ'),
    entidad: document.querySelector('#filterEntidad'),
    estado: document.querySelector('#filterEstado'),
    departamento: document.querySelector('#filterDepartamento'),
    ciudad: document.querySelector('#filterCiudad'),
    fechaDesde: document.querySelector('#filterFechaDesde'),
    fechaHasta: document.querySelector('#filterFechaHasta'),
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

function readStoredTheme() {
  const stored = localStorage.getItem(STORAGE_KEYS.theme);
  if (stored === 'light' || stored === 'dark') return stored;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function applyTheme(theme) {
  const nextTheme = theme === 'light' ? 'light' : 'dark';
  state.theme = nextTheme;
  document.documentElement.dataset.theme = nextTheme;
  localStorage.setItem(STORAGE_KEYS.theme, nextTheme);

  const isDark = nextTheme === 'dark';
  elements.themeToggleButton?.setAttribute('aria-label', isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro');
  elements.themeToggleButton?.setAttribute('aria-pressed', String(isDark));
  if (elements.themeToggleIcon) elements.themeToggleIcon.textContent = isDark ? '☾' : '☀';
}

function toggleTheme() {
  elements.themeToggleButton?.classList.remove('is-switching');
  void elements.themeToggleButton?.offsetWidth;
  elements.themeToggleButton?.classList.add('is-switching');
  applyTheme(state.theme === 'dark' ? 'light' : 'dark');
}

function getSwalTheme() {
  const isLight = state.theme === 'light';
  return {
    background: isLight ? '#ffffff' : '#0f172a',
    color: isLight ? '#0f172a' : '#e2e8f0',
    confirmButtonColor: '#2563eb',
    denyButtonColor: '#0f766e',
    cancelButtonColor: isLight ? '#64748b' : '#334155',
  };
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
  state.resultsPage = 1;
  state.resultsHasNextPage = false;
  state.searchFilters = {};
  state.bookmarks = [];
  state.bookmarksPage = 1;
  state.savedSearches = [];
  state.savedSearchesPage = 1;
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

  if (loggedIn && state.user) {
    elements.profileName.textContent = state.user.name || 'Usuario';
    elements.profileEmail.textContent = state.user.email || 'Sin email';
    if (elements.profileId) {
      elements.profileId.textContent = state.user.id || '—';
    }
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
  window.clearTimeout(showMessage.timeoutId);
  elements.globalMessage.hidden = true;

  if (window.Swal) {
    const swalTheme = getSwalTheme();
    if (type === 'error') {
      window.Swal.fire({
        icon: 'error',
        title: 'No se pudo completar la acción',
        text: message,
        confirmButtonText: 'Entendido',
        background: swalTheme.background,
        color: swalTheme.color,
        iconColor: '#f87171',
        confirmButtonColor: swalTheme.confirmButtonColor,
      });
      return;
    }

    window.Swal.fire({
      toast: true,
      position: 'top-end',
      icon: type === 'error' ? 'error' : type === 'success' ? 'success' : 'info',
      title: message,
      showConfirmButton: false,
      timer: 3000,
      timerProgressBar: true,
      background: swalTheme.background,
      color: swalTheme.color,
      iconColor: type === 'error' ? '#f87171' : type === 'success' ? '#22c55e' : '#60a5fa',
    });
    return;
  }

  elements.globalMessage.textContent = message;
  elements.globalMessage.className = `notice ${type}`;
  elements.globalMessage.hidden = false;

  showMessage.timeoutId = window.setTimeout(() => {
    elements.globalMessage.hidden = true;
  }, 6500);
}

async function promptForSearchName(suggestedName) {
  if (!window.Swal) {
    return window.prompt('Nombre para esta búsqueda', suggestedName);
  }

  const swalTheme = getSwalTheme();
  const result = await window.Swal.fire({
    title: 'Guardar búsqueda',
    text: 'Asigna un nombre claro para reutilizar estos filtros después.',
    input: 'text',
    inputValue: suggestedName,
    inputPlaceholder: 'Nombre de la búsqueda',
    showCancelButton: true,
    confirmButtonText: 'Guardar',
    cancelButtonText: 'Cancelar',
    background: swalTheme.background,
    color: swalTheme.color,
    confirmButtonColor: swalTheme.confirmButtonColor,
    cancelButtonColor: swalTheme.cancelButtonColor,
    inputValidator: (value) => (!value.trim() ? 'Escribe un nombre para la búsqueda.' : null),
  });

  return result.isConfirmed ? result.value : null;
}

async function confirmAction({ title, text, confirmButtonText = 'Confirmar' }) {
  if (!window.Swal) {
    return window.confirm(`${title}\n\n${text}`);
  }

  const swalTheme = getSwalTheme();
  const result = await window.Swal.fire({
    title,
    text,
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText,
    cancelButtonText: 'Cancelar',
    background: swalTheme.background,
    color: swalTheme.color,
    iconColor: '#f59e0b',
    confirmButtonColor: swalTheme.confirmButtonColor,
    cancelButtonColor: swalTheme.cancelButtonColor,
  });

  return result.isConfirmed;
}

function setLoading(isLoading, label = 'Cargando…') {
  state.loading = isLoading;

  document.querySelectorAll('button').forEach((button) => {
    button.disabled = isLoading && button.type === 'submit';
  });
}

function setSearchLoading(isLoading) {
  state.loading = isLoading;
  if (elements.searchButton) {
    elements.searchButton.disabled = isLoading;
    elements.searchButton.classList.toggle('is-loading', isLoading);
    elements.searchButton.setAttribute('aria-busy', String(isLoading));
    elements.searchButton.setAttribute('aria-label', isLoading ? 'Buscando convocatorias' : 'Buscar');
  }
  if (elements.searchButtonLabel) elements.searchButtonLabel.hidden = isLoading;
  if (elements.searchButtonLoader) elements.searchButtonLoader.hidden = !isLoading;
}

function togglePasswordVisibility(button) {
  const input = document.getElementById(button.dataset.passwordToggle);
  if (!input) return;

  const willShow = input.type === 'password';
  input.type = willShow ? 'text' : 'password';
  button.setAttribute('aria-label', willShow ? 'Ocultar contraseña' : 'Mostrar contraseña');
  button.setAttribute('aria-pressed', String(willShow));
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
    if (!input) return;
    const value = input.value.trim();
    if (value) filters[key] = value;
  });

  return filters;
}

function applySearchFilters(filters = {}) {
  Object.entries(elements.filters).forEach(([key, input]) => {
    if (!input) return;
    input.value = filters[key] || '';
  });
}

function renderSelectOptions(select, values, placeholder, selectedValue = '') {
  if (!select) return;
  select.innerHTML = '';

  const placeholderOption = document.createElement('option');
  placeholderOption.value = '';
  placeholderOption.textContent = placeholder;
  select.appendChild(placeholderOption);

  values
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b, 'es'))
    .forEach((value) => {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = value;
      option.selected = value === selectedValue;
      select.appendChild(option);
    });
}

function normalizeOptionName(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

async function loadDepartments() {
  renderSelectOptions(elements.filters.departamento, FALLBACK_DEPARTMENTS, 'Todos', elements.filters.departamento?.value);

  try {
    const response = await fetch(`${COLOMBIA_API_BASE_URL}/Department`);
    if (!response.ok) throw new Error('No fue posible cargar departamentos');

    const departments = await response.json();
    if (!Array.isArray(departments)) return;

    state.departments = departments
      .map((department) => ({
        id: department.id,
        name: department.name,
      }))
      .filter((department) => department.id && department.name);

    renderSelectOptions(
      elements.filters.departamento,
      state.departments.map((department) => department.name),
      'Todos',
      elements.filters.departamento?.value,
    );
  } catch (_error) {
    state.departments = FALLBACK_DEPARTMENTS.map((name) => ({ id: null, name }));
  }
}

function findSelectedDepartment() {
  const selected = normalizeOptionName(elements.filters.departamento?.value);
  if (!selected) return null;
  return state.departments.find((department) => normalizeOptionName(department.name) === selected) || null;
}

async function loadCitiesForSelectedDepartment() {
  const department = findSelectedDepartment();
  const selectedCity = elements.filters.ciudad?.value || '';
  renderSelectOptions(elements.filters.ciudad, [], 'Todos');

  if (!department?.id) return;

  if (state.citiesByDepartmentId.has(department.id)) {
    renderSelectOptions(elements.filters.ciudad, state.citiesByDepartmentId.get(department.id), 'Todos', selectedCity);
    return;
  }

  try {
    const response = await fetch(`${COLOMBIA_API_BASE_URL}/Department/${department.id}/cities`);
    if (!response.ok) throw new Error('No fue posible cargar ciudades');

    const cities = await response.json();
    if (!Array.isArray(cities)) return;

    const cityNames = cities
      .map((city) => city.name)
      .filter(Boolean);

    state.citiesByDepartmentId.set(department.id, cityNames);
    renderSelectOptions(elements.filters.ciudad, cityNames, 'Todos', selectedCity);
  } catch (_error) {
    renderSelectOptions(elements.filters.ciudad, [], 'Todos');
  }
}

async function handleDepartmentChange() {
  if (elements.filters.ciudad) elements.filters.ciudad.value = '';
  await loadCitiesForSelectedDepartment();
}

async function hydrateCityOptionsForCurrentFilter() {
  await loadCitiesForSelectedDepartment();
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
    month: '2-digit',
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

function formatInteger(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return '0';
  return new Intl.NumberFormat('es-CO').format(number);
}

function fileDateStamp() {
  return new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
}

function safeText(value, fallback = 'No disponible') {
  if (value === null || value === undefined || value === '') return fallback;
  return String(value);
}

function compactJoin(values, separator = ' · ') {
  return values
    .map((value) => safeText(value, ''))
    .filter(Boolean)
    .join(separator) || 'No disponible';
}

function escapeHtml(value) {
  return safeText(value, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function rawValue(item, field, fallback = 'No disponible') {
  const value = item.raw?.[field];
  if (value && typeof value === 'object' && 'url' in value) {
    return safeText(value.url, fallback);
  }
  return safeText(value, fallback);
}

function extractUrl(value) {
  if (!value) return '';
  if (typeof value === 'object') return safeText(value.url || value.href || '', '');

  const text = String(value).trim();
  if (!text) return '';

  if (text.startsWith('{')) {
    try {
      const parsed = JSON.parse(text);
      return extractUrl(parsed);
    } catch (_error) {
      return text;
    }
  }

  return text;
}

function detailRow(label, value) {
  return `<div class="detail-row"><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`;
}

function detailSection(title, rows, icon = '') {
  const visibleRows = rows.filter(([, value]) => safeText(value, '') !== '');
  if (!visibleRows.length) return '';

  return `
    <section class="detail-section">
      <h3>${icon ? `<span class="detail-section-icon">${escapeHtml(icon)}</span>` : ''}${escapeHtml(title)}</h3>
      <dl>${visibleRows.map(([label, value]) => detailRow(label, value)).join('')}</dl>
    </section>
  `;
}

function getSourceUrl(item) {
  return extractUrl(item.url)
    || extractUrl(item.sourceUrl)
    || extractUrl(item.raw?.urlproceso)
    || extractUrl(rawValue(item, 'urlproceso', ''));
}

function buildDetailHtml(item) {
  const processReference = rawValue(item, 'referencia_del_proceso', '');
  const processId = item.id || rawValue(item, 'id_del_proceso', '');
  const location = item.location || compactJoin([rawValue(item, 'ciudad_entidad', ''), rawValue(item, 'departamento_entidad', '')], ', ');

  return `
    <div class="convocatoria-detail">
      <header class="detail-header">
        <div class="detail-header-topline">
          <span class="detail-entity-chip"><span aria-hidden="true">🏛️</span>${escapeHtml(safeText(item.entity, 'Entidad'))}</span>
          <span class="detail-status-chip"><span aria-hidden="true">●</span>${escapeHtml(safeText(item.openingStatus || item.procedureStatus, 'Sin estado'))}</span>
          <span class="detail-muted-chip"><span aria-hidden="true">📌</span>${escapeHtml(safeText(item.status, 'Sin fase'))}</span>
        </div>
        <h2>${escapeHtml(safeText(item.fullTitle || item.title, 'Convocatoria sin título'))}</h2>
        <p>${escapeHtml(safeText(item.description, 'Sin descripción disponible.'))}</p>
      </header>

      <div class="detail-summary">
        <div class="detail-summary-card detail-summary-card-wide"><span><i aria-hidden="true">🏛️</i> Entidad contratante</span><strong>${escapeHtml(safeText(item.entityFull || item.entity, 'Entidad no disponible'))}</strong></div>
        <div class="detail-summary-card detail-summary-card-value"><span><i aria-hidden="true">💰</i> Valor estimado</span><strong>${escapeHtml(formatCurrency(item.amount))}</strong></div>
        <div class="detail-summary-card"><span><i aria-hidden="true">📍</i> Ubicación</span><strong>${escapeHtml(location)}</strong></div>
        <div class="detail-summary-card"><span><i aria-hidden="true">⚖️</i> Modalidad</span><strong>${escapeHtml(safeText(item.modality, 'No disponible'))}</strong></div>
        <div class="detail-summary-card"><span><i aria-hidden="true">📄</i> Contrato</span><strong>${escapeHtml(safeText(item.contractType, 'No disponible'))}</strong></div>
        <div class="detail-summary-card"><span><i aria-hidden="true">📅</i> Publicado</span><strong>${escapeHtml(formatDate(item.publicationDate))}</strong></div>
      </div>

      <div class="detail-process-strip" aria-label="Identificadores del proceso">
        <span><strong>🔎 Proceso</strong>${escapeHtml(safeText(processId, 'No disponible'))}</span>
        <span><strong># Referencia</strong>${escapeHtml(safeText(processReference, 'No disponible'))}</span>
        <span><strong>⏱️ Duración</strong>${escapeHtml(safeText(item.duration, 'No disponible'))}</span>
        <span><strong>✓ Adjudicado</strong>${escapeHtml(safeText(item.awarded, 'No disponible'))}</span>
      </div>

      <div class="detail-section-grid">
      ${detailSection('Datos de la entidad', [
        ['Entidad', item.entityFull || rawValue(item, 'entidad', '')],
        ['NIT', rawValue(item, 'nit_entidad', '')],
        ['Código entidad', rawValue(item, 'codigo_entidad', '')],
        ['Ubicación', location],
        ['Orden', rawValue(item, 'ordenentidad', '')],
        ['Código PCI', rawValue(item, 'codigo_pci', '')],
      ], '🏛️')}
      ${detailSection('Datos del proceso', [
        ['ID proceso', item.id || rawValue(item, 'id_del_proceso', '')],
        ['Referencia', rawValue(item, 'referencia_del_proceso', '')],
        ['PPI', rawValue(item, 'ppi', '')],
        ['Portafolio', rawValue(item, 'id_del_portafolio', '')],
        ['Número de lotes', rawValue(item, 'numero_de_lotes', '')],
      ], '🔎')}
      ${detailSection('Modalidad y contrato', [
        ['Modalidad', item.modality || rawValue(item, 'modalidad_de_contratacion', '')],
        ['Justificación', rawValue(item, 'justificaci_n_modalidad_de', '')],
        ['Tipo de contrato', item.contractType || rawValue(item, 'tipo_de_contrato', '')],
        ['Subtipo', rawValue(item, 'subtipo_de_contrato', '')],
        ['Categoría principal', rawValue(item, 'codigo_principal_de_categoria', '')],
        ['Categorías adicionales', rawValue(item, 'categorias_adicionales', '')],
      ], '⚖️')}
      ${detailSection('Fechas y ejecución', [
        ['Publicación', formatDate(item.publicationDate || rawValue(item, 'fecha_de_publicacion_del', ''))],
        ['Última publicación', formatDate(rawValue(item, 'fecha_de_ultima_publicaci', ''))],
        ['Publicación fase 3', formatDate(rawValue(item, 'fecha_de_publicacion_fase_3', ''))],
        ['Duración', item.duration || compactJoin([rawValue(item, 'duracion', ''), rawValue(item, 'unidad_de_duracion', '')], ' ')],
        ['Ciudad unidad ejecutora', rawValue(item, 'ciudad_de_la_unidad_de', '')],
        ['Unidad ejecutora', rawValue(item, 'nombre_de_la_unidad_de', '')],
      ], '📅')}
      ${detailSection('Participación e interacción', [
        ['Proveedores invitados', rawValue(item, 'proveedores_invitados', '')],
        ['Con invitación', rawValue(item, 'proveedores_con_invitacion', '')],
        ['Visualizaciones', rawValue(item, 'visualizaciones_del', '')],
        ['Manifestaron interés', rawValue(item, 'proveedores_que_manifestaron', '')],
        ['Respuestas al procedimiento', rawValue(item, 'respuestas_al_procedimiento', '')],
        ['Respuestas externas', rawValue(item, 'respuestas_externas', '')],
        ['Respuestas a ofertas', rawValue(item, 'conteo_de_respuestas_a_ofertas', '')],
        ['Proveedores únicos', rawValue(item, 'proveedores_unicos_con', '')],
      ], '👥')}
      ${detailSection('Adjudicación', [
        ['Adjudicado', item.awarded || rawValue(item, 'adjudicado', '')],
        ['ID adjudicación', rawValue(item, 'id_adjudicacion', '')],
        ['Valor adjudicación', formatCurrency(rawValue(item, 'valor_total_adjudicacion', ''))],
        ['Adjudicador', rawValue(item, 'nombre_del_adjudicador', '')],
        ['Proveedor', rawValue(item, 'nombre_del_proveedor', '')],
        ['NIT proveedor', rawValue(item, 'nit_del_proveedor_adjudicado', '')],
        ['Código proveedor', rawValue(item, 'codigoproveedor', '')],
        ['Ubicación proveedor', compactJoin([rawValue(item, 'ciudad_proveedor', ''), rawValue(item, 'departamento_proveedor', '')], ', ')],
      ], '✓')}
      </div>
    </div>
  `;
}

async function openConvocatoriaDetail(item) {
  if (!window.Swal) {
    window.alert(`${safeText(item.fullTitle || item.title, 'Convocatoria sin título')}\n\n${safeText(item.description, 'Sin descripción disponible.')}`);
    return;
  }

  const sourceUrl = getSourceUrl(item);
  const swalTheme = getSwalTheme();
  const result = await window.Swal.fire({
    html: buildDetailHtml(item),
    width: 'min(1240px, calc(100vw - 44px))',
    showConfirmButton: true,
    showDenyButton: Boolean(sourceUrl),
    confirmButtonText: 'Cerrar',
    denyButtonText: 'Abrir proceso oficial',
    background: swalTheme.background,
    color: swalTheme.color,
    confirmButtonColor: swalTheme.confirmButtonColor,
    denyButtonColor: swalTheme.denyButtonColor,
    customClass: {
      popup: 'detail-modal',
      actions: 'detail-modal-actions',
      confirmButton: 'detail-close-button',
      denyButton: 'detail-official-button',
    },
  });

  if (result.isDenied && sourceUrl) {
    window.open(sourceUrl, '_blank', 'noopener,noreferrer');
  }
}

function normalizeForBookmark(convocatoria) {
  return {
    externalId: safeText(convocatoria.id, ''),
    title: convocatoria.title || null,
    entityName: convocatoria.entityFull || convocatoria.entity || null,
    status: convocatoria.status || null,
    processDate: convocatoria.publicationDate || null,
    amount: convocatoria.amount,
    sourceUrl: convocatoria.url || null,
    raw: convocatoria.raw || convocatoria,
  };
}

function renderResults() {
  elements.resultsList.innerHTML = '';
  renderPaginationControls();
  syncExportButtons();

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
    const entityPill = fragment.querySelector('.result-entity-pill');
    const opening = fragment.querySelector('.result-opening');
    const status = fragment.querySelector('.result-status');
    const location = fragment.querySelector('.result-location');
    const context = fragment.querySelector('.result-context');
    const date = fragment.querySelector('.result-date');
    const amount = fragment.querySelector('.result-amount');
    const duration = fragment.querySelector('.result-duration');
    const awarded = fragment.querySelector('.result-awarded');
    const link = fragment.querySelector('.result-link');
    const detailButton = fragment.querySelector('.result-detail-button');
    const bookmarkButton = fragment.querySelector('.bookmark-button');

    title.textContent = safeText(item.title, 'Convocatoria sin título');
    entityPill.textContent = safeText(item.entity, 'Entidad no disponible');
    opening.textContent = safeText(item.openingStatus, 'Sin apertura');
    status.textContent = safeText(item.status, 'Sin estado');
    location.textContent = safeText(item.location, 'Ubicación no disponible');
    context.textContent = compactJoin([item.modality, item.contractType]);
    date.textContent = formatDate(item.publicationDate);
    amount.textContent = formatCurrency(item.amount);
    duration.textContent = safeText(item.duration, 'No disponible');
    awarded.textContent = safeText(item.awarded, 'No disponible');

    if (item.url) {
      link.href = item.url;
    } else {
      link.removeAttribute('href');
      link.setAttribute('aria-disabled', 'true');
      link.textContent = 'Sin enlace';
    }

    detailButton.addEventListener('click', () => openConvocatoriaDetail(item));
    bookmarkButton.addEventListener('click', () => saveBookmark(item));
    card.dataset.externalId = item.id || '';
    elements.resultsList.appendChild(fragment);
  });

  renderPaginationControls();
  syncExportButtons();
}

function syncExportButtons() {
  const disabled = !state.results.length;
  if (elements.exportCsvButton) elements.exportCsvButton.disabled = disabled;
  if (elements.exportPdfButton) elements.exportPdfButton.disabled = disabled;
}

function getExportRows() {
  return state.results.map((item) => ({
    id: safeText(item.id, ''),
    titulo: safeText(item.fullTitle || item.title, ''),
    entidad: safeText(item.entityFull || item.entity, ''),
    ubicacion: safeText(item.location, ''),
    modalidad: safeText(item.modality, ''),
    contrato: safeText(item.contractType, ''),
    estado: safeText(item.status, ''),
    apertura: safeText(item.openingStatus || item.procedureStatus, ''),
    valor: formatCurrency(item.amount),
    publicado: formatDate(item.publicationDate),
    duracion: safeText(item.duration, ''),
    adjudicado: safeText(item.awarded, ''),
    url: getSourceUrl(item),
  }));
}

function assertExportableResults() {
  if (state.results.length) return true;
  showMessage('No hay resultados cargados para exportar.', 'error');
  return false;
}

function escapeCsvCell(value) {
  const text = String(value ?? '');
  return /[",\n\r;]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function exportResultsCsv() {
  if (!assertExportableResults()) return;

  const rows = getExportRows();
  const headers = Object.keys(rows[0]);
  const csv = [
    headers.join(';'),
    ...rows.map((row) => headers.map((header) => escapeCsvCell(row[header])).join(';')),
  ].join('\n');

  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `convocatorias-${fileDateStamp()}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function exportResultsPdf() {
  if (!assertExportableResults()) return;

  const rows = getExportRows();
  const filters = Object.entries(state.searchFilters)
    .map(([key, value]) => `${key}: ${value}`)
    .join(' | ') || 'Sin filtros';
  const pageStart = (state.resultsPage - 1) * state.resultsPerPage + 1;
  const pageEnd = pageStart + state.results.length - 1;
  const reportWindow = window.open('', '_blank');

  if (!reportWindow) {
    showMessage('El navegador bloqueó la ventana de exportación.', 'error');
    return;
  }

  reportWindow.document.write(`
    <!doctype html>
    <html lang="es">
      <head>
        <meta charset="utf-8" />
        <title>Convocatorias SECOP</title>
        <style>
          body { font-family: Arial, sans-serif; color: #0f172a; margin: 28px; }
          header { border-bottom: 2px solid #2563eb; margin-bottom: 18px; padding-bottom: 12px; }
          h1 { margin: 0 0 8px; font-size: 22px; }
          p { margin: 0; color: #475569; font-size: 12px; line-height: 1.45; }
          table { width: 100%; border-collapse: collapse; font-size: 10px; }
          th, td { border: 1px solid #cbd5e1; padding: 6px; text-align: left; vertical-align: top; }
          th { background: #e2e8f0; color: #0f172a; }
          a { color: #1d4ed8; text-decoration: none; }
          @media print { body { margin: 16px; } }
        </style>
      </head>
      <body>
        <header>
          <h1>Convocatorias SECOP</h1>
          <p>Exportado: ${escapeHtml(new Date().toLocaleString('es-CO'))}</p>
          <p>Resultados en esta página: ${formatInteger(pageStart)}-${formatInteger(pageEnd)}</p>
          <p>Filtros: ${escapeHtml(filters)}</p>
        </header>
        <table>
          <thead>
            <tr>
              <th>Título</th>
              <th>Entidad</th>
              <th>Ubicación</th>
              <th>Estado</th>
              <th>Valor</th>
              <th>Publicado</th>
              <th>URL</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map((row) => `
              <tr>
                <td>${escapeHtml(row.titulo)}</td>
                <td>${escapeHtml(row.entidad)}</td>
                <td>${escapeHtml(row.ubicacion)}</td>
                <td>${escapeHtml(row.estado)}</td>
                <td>${escapeHtml(row.valor)}</td>
                <td>${escapeHtml(row.publicado)}</td>
                <td>${row.url ? `<a href="${escapeHtml(row.url)}">${escapeHtml(row.url)}</a>` : ''}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
        <script>
          window.addEventListener('load', () => {
            window.print();
          });
        </script>
      </body>
    </html>
  `);
  reportWindow.document.close();
}

function renderPaginationControls() {
  if (!elements.paginationControls) return;
  elements.paginationControls.innerHTML = '';

  if (!state.results.length || (state.resultsPage === 1 && !state.resultsHasNextPage)) {
    elements.paginationControls.hidden = true;
    return;
  }

  elements.paginationControls.hidden = false;

  const pageInfo = document.createElement('span');
  pageInfo.className = 'pagination-info';
  const start = (state.resultsPage - 1) * state.resultsPerPage + 1;
  const end = start + state.results.length - 1;

  const rangeInfo = document.createElement('span');
  rangeInfo.textContent = `${formatInteger(start)}-${formatInteger(end)}`;

  const pageBadge = document.createElement('span');
  pageBadge.className = 'pagination-current';
  pageBadge.textContent = `Página ${state.resultsPage}`;

  pageInfo.append(rangeInfo, pageBadge);

  const previousButton = document.createElement('button');
  previousButton.className = 'button button-ghost button-small';
  previousButton.type = 'button';
  previousButton.textContent = 'Anterior';
  previousButton.disabled = state.resultsPage === 1;
  previousButton.addEventListener('click', () => changeResultsPage(state.resultsPage - 1));

  const nextButton = document.createElement('button');
  nextButton.className = 'button button-ghost button-small';
  nextButton.type = 'button';
  nextButton.textContent = 'Siguiente';
  nextButton.disabled = !state.resultsHasNextPage;
  nextButton.addEventListener('click', () => changeResultsPage(state.resultsPage + 1));

  elements.paginationControls.append(previousButton, pageInfo, nextButton);
}

async function changeResultsPage(page) {
  const nextPage = Math.max(page, 1);
  if (nextPage > state.resultsPage && !state.resultsHasNextPage) return;
  if (nextPage === state.resultsPage || state.loading) return;
  await fetchResultsPage(nextPage);
  elements.resultsList?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function renderSidePagination(container, currentPage, totalPages, onChange) {
  if (totalPages <= 1) return;

  const controls = document.createElement('nav');
  controls.className = 'side-pagination';
  controls.setAttribute('aria-label', 'Paginación de lista lateral');

  const previousButton = document.createElement('button');
  previousButton.type = 'button';
  previousButton.className = 'side-page-button';
  previousButton.textContent = 'Anterior';
  previousButton.disabled = currentPage === 1;
  previousButton.addEventListener('click', () => onChange(currentPage - 1));

  const info = document.createElement('span');
  info.className = 'side-page-info';
  info.textContent = `${currentPage}/${totalPages}`;

  const nextButton = document.createElement('button');
  nextButton.type = 'button';
  nextButton.className = 'side-page-button';
  nextButton.textContent = 'Siguiente';
  nextButton.disabled = currentPage === totalPages;
  nextButton.addEventListener('click', () => onChange(currentPage + 1));

  controls.append(previousButton, info, nextButton);
  container.appendChild(controls);
}

function renderBookmarks() {
  if (elements.bookmarksCountBadge) {
    elements.bookmarksCountBadge.textContent = `${state.bookmarks.length} guardada${state.bookmarks.length === 1 ? '' : 's'}`;
  }
  elements.bookmarksList.innerHTML = '';

  if (!state.bookmarks.length) {
    elements.bookmarksList.className = 'compact-list empty-state';
    elements.bookmarksList.textContent = 'No hay convocatorias guardadas todavía.';
    return;
  }

  elements.bookmarksList.className = 'compact-list';
  const totalPages = Math.max(Math.ceil(state.bookmarks.length / SIDE_PAGE_SIZE), 1);
  state.bookmarksPage = Math.min(Math.max(state.bookmarksPage, 1), totalPages);
  const start = (state.bookmarksPage - 1) * SIDE_PAGE_SIZE;
  const pageItems = state.bookmarks.slice(start, start + SIDE_PAGE_SIZE);

  pageItems.forEach((bookmark) => {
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

  renderSidePagination(elements.bookmarksList, state.bookmarksPage, totalPages, (page) => {
    state.bookmarksPage = page;
    renderBookmarks();
  });
}

function renderSavedSearches() {
  if (elements.savedSearchesCountBadge) {
    elements.savedSearchesCountBadge.textContent = `${state.savedSearches.length} filtro${state.savedSearches.length === 1 ? '' : 's'}`;
  }
  elements.savedSearchesList.innerHTML = '';

  if (!state.savedSearches.length) {
    elements.savedSearchesList.className = 'compact-list empty-state';
    elements.savedSearchesList.textContent = 'No hay búsquedas guardadas todavía.';
    return;
  }

  elements.savedSearchesList.className = 'compact-list';
  const totalPages = Math.max(Math.ceil(state.savedSearches.length / SIDE_PAGE_SIZE), 1);
  state.savedSearchesPage = Math.min(Math.max(state.savedSearchesPage, 1), totalPages);
  const start = (state.savedSearchesPage - 1) * SIDE_PAGE_SIZE;
  const pageItems = state.savedSearches.slice(start, start + SIDE_PAGE_SIZE);

  pageItems.forEach((savedSearch) => {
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
    applyButton.addEventListener('click', async () => {
      applySearchFilters(savedSearch.filters);
      await hydrateCityOptionsForCurrentFilter();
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

  renderSidePagination(elements.savedSearchesList, state.savedSearchesPage, totalPages, (page) => {
    state.savedSearchesPage = page;
    renderSavedSearches();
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
    state.bookmarksPage = 1;
    state.savedSearchesPage = 1;
    renderSessionChrome();
    renderBookmarks();
    renderSavedSearches();

    state.searchFilters = {};
    state.resultsPage = 1;
    applySearchFilters(state.searchFilters);
    await fetchResultsPage(1);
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
    showMessage('Cuenta creada. Entraste al portal.', 'success');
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
    showMessage('Sesión iniciada. Bienvenido al portal.', 'success');
    navigate(ROUTES.dashboard, { replace: true });
    await hydratePrivateData();
  } catch (error) {
    showMessage(error.message, 'error');
  } finally {
    setLoading(false);
  }
}

async function fetchResultsPage(page = 1, { showSummary = false } = {}) {
  const nextPage = Math.max(page, 1);
  const offset = (nextPage - 1) * state.resultsPerPage;
  const query = buildSearchQuery({
    ...state.searchFilters,
    limit: state.resultsPerPage + 1,
    offset,
  });

  setSearchLoading(true);
  try {
    const response = await apiRequest(`/convocatorias/search?${query}`);
    const data = response.data || [];
    state.results = data.slice(0, state.resultsPerPage);
    state.resultsHasNextPage = data.length > state.resultsPerPage;
    state.resultsPage = nextPage;
    renderResults();
    if (showSummary) {
      const visibleResults = formatInteger(state.results.length);
      const nextHint = state.resultsHasNextPage ? ' Hay más resultados disponibles.' : '';
      showMessage(`Consulta completada: ${visibleResults} resultado(s) en esta página.${nextHint}`, 'success');
    }
  } catch (error) {
    showMessage(error.message, 'error');
  } finally {
    setSearchLoading(false);
  }
}

async function handleSearchSubmit(event) {
  event?.preventDefault();
  if (!isAuthenticated()) {
    navigate(ROUTES.login);
    showMessage('Debes iniciar sesión para buscar convocatorias.', 'error');
    return;
  }

  state.searchFilters = getSearchFilters();
  state.resultsPage = 1;
  await fetchResultsPage(1, { showSummary: true });
}

async function saveBookmark(convocatoria) {
  if (!convocatoria.id) {
    showMessage('La convocatoria no tiene ID y no puede guardarse.', 'error');
    return;
  }

  setLoading(true, 'Guardando convocatoria…');
  try {
    await apiRequest('/bookmarks', {
      method: 'POST',
      body: JSON.stringify({ convocatoria: normalizeForBookmark(convocatoria) }),
    });
    showMessage('Convocatoria guardada.', 'success');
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
  const confirmed = await confirmAction({
    title: 'Eliminar convocatoria',
    text: 'Esta convocatoria saldrá de tus guardadas.',
    confirmButtonText: 'Eliminar',
  });

  if (!confirmed) return;

  setLoading(true, 'Eliminando convocatoria…');
  try {
    await apiRequest(`/bookmarks/${id}`, { method: 'DELETE' });
    showMessage('Convocatoria eliminada.', 'success');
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
  const name = await promptForSearchName(suggestedName);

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
  const confirmed = await confirmAction({
    title: 'Eliminar búsqueda',
    text: 'Esta búsqueda guardada dejará de estar disponible.',
    confirmButtonText: 'Eliminar',
  });

  if (!confirmed) return;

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
  state.results = [];
  state.resultsPage = 1;
  state.resultsHasNextPage = false;
  state.searchFilters = {};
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

  elements.themeToggleButton?.addEventListener('click', toggleTheme);
  elements.themeToggleButton?.addEventListener('animationend', () => {
    elements.themeToggleButton?.classList.remove('is-switching');
  });

  elements.registerForm.addEventListener('submit', handleRegister);
  elements.loginForm.addEventListener('submit', handleLogin);
  elements.passwordToggleButtons.forEach((button) => {
    button.addEventListener('click', () => togglePasswordVisibility(button));
  });
  elements.filters.departamento?.addEventListener('change', handleDepartmentChange);
  elements.searchForm.addEventListener('submit', handleSearchSubmit);
  elements.logoutButton.addEventListener('click', () => {
    if (elements.userMenu) elements.userMenu.open = false;
    clearSession();
    navigate(ROUTES.login, { replace: true });
    showMessage('Sesión cerrada.', 'info');
  });
  elements.clearSearchButton.addEventListener('click', clearSearchForm);
  elements.saveSearchButton.addEventListener('click', saveCurrentSearch);
  elements.exportCsvButton?.addEventListener('click', exportResultsCsv);
  elements.exportPdfButton?.addEventListener('click', exportResultsPdf);
}

function init() {
  applyTheme(state.theme);
  bindEvents();
  loadDepartments();
  renderRoute();
  renderResults();
  renderBookmarks();
  renderSavedSearches();
  hydratePrivateData();
}

init();
