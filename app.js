/* ==========================================================================
   Colegio Sebastián Elcano de San Bernardo · Departamento de Inglés
   Controlador de Navegación por Cursos, Unidades y Búsqueda Global
   ========================================================================== */

let PORTAL_DATA = null;

const state = {
  view: 'home',         // 'home' | 'course' | 'search'
  courseSlug: null,
  unitSlug: null,
  filterType: 'all',    // 'all' | 'exercise' | 'game' | 'video' | 'file' | 'link'
  searchQuery: ''
};

const TYPE_LABELS = {
  all: 'Todo',
  exercise: 'Ejercicios',
  game: 'Juegos',
  video: 'Videos',
  file: 'Guías / PPT',
  link: 'Enlaces'
};

async function initPortal() {
  try {
    const res = await fetch('content.json');
    if (!res.ok) throw new Error('HTTP ' + res.status);
    PORTAL_DATA = await res.json();
  } catch (err) {
    if (window.EMBEDDED_PORTAL_DATA) {
      PORTAL_DATA = window.EMBEDDED_PORTAL_DATA;
    } else {
      document.getElementById('app-root').innerHTML =
        '<div class="empty-box"><h3>No se pudo cargar la base de recursos</h3><p>Verifique que <code>content.json</code> esté disponible en el servidor.</p></div>';
      return;
    }
  }

  renderTopMenu();
  syncStateWithHash();
  window.addEventListener('hashchange', syncStateWithHash);

  const searchInput = document.getElementById('global-search-input');
  searchInput.addEventListener('input', (e) => {
    const q = e.target.value.trim();
    state.searchQuery = q;
    if (q.length >= 2) {
      state.view = 'search';
      renderView();
    } else if (q.length === 0 && state.view === 'search') {
      syncStateWithHash();
    }
  });
}

function renderTopMenu() {
  const nav = document.getElementById('course-nav-inner');
  let html = `<button class="nav-item-btn" data-slug="home" onclick="navigateTo('home')">Inicio</button>`;

  for (const sec of PORTAL_DATA.sections) {
    const isListening = sec.slug === 'listening-practice';
    const subTag = !isListening ? `<span class="nav-badge-en">(${sec.title})</span>` : '';
    html += `
      <button class="nav-item-btn ${isListening ? 'listening-pill' : ''}"
              data-slug="${sec.slug}"
              onclick="navigateTo('${sec.slug}')">
        ${sec.shortLabel} ${subTag}
      </button>
    `;
  }
  nav.innerHTML = html;
}

function updateActiveMenu() {
  document.querySelectorAll('.nav-item-btn').forEach(btn => {
    const slug = btn.getAttribute('data-slug');
    const active = (state.view === 'home' && slug === 'home') ||
                   (state.view === 'course' && slug === state.courseSlug);
    btn.classList.toggle('active', active);
  });
}

function navigateTo(courseSlug, unitSlug = null) {
  const searchInput = document.getElementById('global-search-input');
  if (searchInput) searchInput.value = '';
  state.searchQuery = '';

  if (courseSlug === 'home') {
    window.location.hash = 'home';
  } else if (unitSlug) {
    window.location.hash = `${courseSlug}/${unitSlug}`;
  } else {
    window.location.hash = courseSlug;
  }
}

function syncStateWithHash() {
  const rawHash = window.location.hash.replace(/^#/, '');
  if (!rawHash || rawHash === 'home') {
    state.view = 'home';
    state.courseSlug = null;
    state.unitSlug = null;
    state.filterType = 'all';
    updateActiveMenu();
    renderView();
    return;
  }

  const [courseSlug, unitSlug] = rawHash.split('/');
  const sec = PORTAL_DATA.sections.find(s => s.slug === courseSlug);

  if (!sec) {
    state.view = 'home';
    updateActiveMenu();
    renderView();
    return;
  }

  state.view = 'course';
  state.courseSlug = sec.slug;
  state.filterType = 'all';

  if (sec.units && sec.units.length > 0) {
    if (unitSlug && sec.units.some(u => u.slug === unitSlug)) {
      state.unitSlug = unitSlug;
    } else {
      const firstPopulated = sec.units.find(u => u.hasContent) || sec.units[0];
      state.unitSlug = firstPopulated.slug;
    }
  } else {
    state.unitSlug = null;
  }

  updateActiveMenu();
  renderView();
}

function renderView() {
  const root = document.getElementById('app-root');
  if (state.view === 'search') {
    renderSearchResults(root);
  } else if (state.view === 'course') {
    renderCourseWorkspace(root);
  } else {
    renderHomeDashboard(root);
  }
}

function renderHomeDashboard(root) {
  const welcomePost = PORTAL_DATA.posts && PORTAL_DATA.posts[0];
  const welcomeHtml = welcomePost
    ? welcomePost.html.replace(/<\/?blockquote[^>]*>/g, '')
    : '<p>Plataforma de práctica interactiva del Departamento de Inglés del Colegio Sebastián Elcano.</p>';

  const logoSrc = window.EMBEDDED_LOGO_URI || 'logo.png';

  const cardsHtml = PORTAL_DATA.sections.map(sec => {
    const isListening = sec.units.length === 0;
    const totalResources = isListening
      ? sec.resources.length
      : sec.units.reduce((sum, u) => sum + u.resources.length, 0);

    let unitsPreview = '';
    if (isListening) {
      unitsPreview = `
        <span class="unit-chip">A1 · A2 · B1 · B2</span>
        <span class="unit-chip">LearnEnglish Teens</span>
      `;
    } else {
      unitsPreview = sec.units.map(u => `
        <span class="unit-chip ${u.hasContent ? '' : 'muted'}">${u.shortTitle}</span>
      `).join('');
    }

    return `
      <article class="course-card ${isListening ? 'listening-card' : ''}" onclick="navigateTo('${sec.slug}')">
        <div>
          <div class="course-card-head">
            <div>
              <div class="course-card-title">${sec.label}</div>
              <div class="course-card-en">${sec.title} · ${sec.levelGroup}</div>
            </div>
            ${sec.cefr ? `<span class="cefr-pill">MCER ${sec.cefr}</span>` : ''}
          </div>
          <div class="unit-chips-preview">${unitsPreview}</div>
        </div>
        <div class="course-card-foot">
          <span>${totalResources} actividades y recursos</span>
          <span class="cta-arrow">Ingresar →</span>
        </div>
      </article>
    `;
  }).join('');

  root.innerHTML = `
    <section class="hero-card">
      <div class="hero-text">
        <span class="hero-tag">Colegio Sebastián Elcano · San Bernardo</span>
        <h2>English Activities Portal</h2>
        ${welcomeHtml}
      </div>
      <div class="hero-emblem">
        <img src="${logoSrc}" alt="Insignia Colegio Sebastián Elcano" />
      </div>
    </section>

    <div class="section-bar">
      <h3>Cursos y Áreas de Práctica</h3>
      <span>Seleccione un curso en el menú superior o en las tarjetas inferiores</span>
    </div>

    <section class="courses-grid">
      ${cardsHtml}
    </section>
  `;
}

function renderCourseWorkspace(root) {
  const sec = PORTAL_DATA.sections.find(s => s.slug === state.courseSlug);
  if (!sec) return renderHomeDashboard(root);

  // Listening Practice (sin subunidades)
  if (!sec.units || sec.units.length === 0) {
    const filterBar = renderFilterBar(sec.resources);
    const body = state.filterType === 'all'
      ? `<div class="rich-unit-body">${sec.html}</div>`
      : renderResourceGrid(sec.resources, state.filterType);

    root.innerHTML = `
      <section class="content-panel">
        <div class="panel-header">
          <div>
            <h2>${sec.label} (${sec.title})</h2>
            <p class="panel-meta">Práctica de comprensión auditiva graduada por nivel MCER · ${sec.resources.length} actividades</p>
          </div>
          ${filterBar}
        </div>
        ${body}
      </section>
    `;
    return;
  }

  // Curso con unidades en barra lateral
  const activeUnit = sec.units.find(u => u.slug === state.unitSlug) || sec.units[0];

  const sidebarItems = sec.units.map(u => `
    <li>
      <button class="unit-nav-btn ${u.slug === activeUnit.slug ? 'active' : ''}"
              onclick="navigateTo('${sec.slug}', '${u.slug}')">
        <span>${u.shortTitle}</span>
        <span class="unit-res-badge">${u.resources.length}</span>
      </button>
    </li>
  `).join('');

  let mainBody = '';
  if (!activeUnit.hasContent) {
    mainBody = `
      <div class="empty-box">
        <h3>Unidad sin actividades publicadas</h3>
        <p>Los recursos de <strong>${sec.label} · ${activeUnit.shortTitle}</strong> aún no se encuentran cargados en el portal.</p>
      </div>
    `;
  } else if (state.filterType === 'all') {
    mainBody = `<div class="rich-unit-body">${activeUnit.html}</div>`;
  } else {
    mainBody = renderResourceGrid(activeUnit.resources, state.filterType);
  }

  root.innerHTML = `
    <div class="course-layout">
      <aside class="units-sidebar">
        <div class="sidebar-top">
          <h2>${sec.label} (${sec.title})</h2>
          <p>${sec.levelGroup} · Nivel MCER ${sec.cefr}</p>
        </div>
        <ul class="units-menu">${sidebarItems}</ul>
      </aside>

      <section class="content-panel">
        <div class="panel-header">
          <div>
            <h2>${sec.label} · ${activeUnit.shortTitle}</h2>
            <p class="panel-meta">${activeUnit.resources.length} recursos disponibles en esta unidad</p>
          </div>
          ${activeUnit.hasContent ? renderFilterBar(activeUnit.resources) : ''}
        </div>
        ${mainBody}
      </section>
    </div>
  `;
}

function renderFilterBar(resources) {
  if (!resources || resources.length === 0) return '';
  const counts = { all: resources.length };
  for (const r of resources) {
    counts[r.type] = (counts[r.type] || 0) + 1;
  }
  const types = ['all', 'exercise', 'game', 'video', 'file', 'link'].filter(t => counts[t] > 0);
  if (types.length <= 2) return '';

  return `<div class="filter-group">` + types.map(t => `
    <button class="filter-pill ${state.filterType === t ? 'active' : ''}" onclick="applyTypeFilter('${t}')">
      ${TYPE_LABELS[t]} (${counts[t]})
    </button>
  `).join('') + `</div>`;
}

function applyTypeFilter(type) {
  state.filterType = type;
  renderView();
}

function renderResourceGrid(resources, type) {
  const list = type === 'all' ? resources : resources.filter(r => r.type === type);
  if (list.length === 0) {
    return `<div class="empty-box"><p>No existen recursos en esta categoría.</p></div>`;
  }
  return `<div class="cards-grid">` + list.map(r => `
    <article class="resource-card">
      <div class="res-card-top">
        <span class="res-type-badge type-${r.type}">${TYPE_LABELS[r.type] || r.type}</span>
        <span class="res-topic-tag" title="${r.topic}">${r.topic}</span>
      </div>
      <a class="res-card-link" href="${r.url}" target="_blank" rel="noopener noreferrer">${r.title} ↗</a>
    </article>
  `).join('') + `</div>`;
}

function renderSearchResults(root) {
  const q = state.searchQuery.toLowerCase();
  const hits = [];

  for (const sec of PORTAL_DATA.sections) {
    for (const r of sec.resources) {
      if (r.title.toLowerCase().includes(q) || r.topic.toLowerCase().includes(q) || sec.label.toLowerCase().includes(q)) {
        hits.push({ ...r, place: sec.label, hash: sec.slug });
      }
    }
    for (const u of sec.units) {
      for (const r of u.resources) {
        if (r.title.toLowerCase().includes(q) || r.topic.toLowerCase().includes(q) || u.title.toLowerCase().includes(q) || sec.label.toLowerCase().includes(q)) {
          hits.push({ ...r, place: `${sec.label} · ${u.shortTitle}`, hash: `${sec.slug}/${u.slug}` });
        }
      }
    }
  }

  const cards = hits.slice(0, 90).map(h => `
    <article class="resource-card">
      <div class="res-card-top">
        <span class="res-type-badge type-${h.type}">${TYPE_LABELS[h.type] || h.type}</span>
        <span class="res-topic-tag" title="${h.place}">${h.place}</span>
      </div>
      <a class="res-card-link" href="${h.url}" target="_blank" rel="noopener noreferrer">${h.title} ↗</a>
      <div class="res-card-foot">
        <span>Tema: ${h.topic}</span>
        <a href="#${h.hash}">Ir a unidad →</a>
      </div>
    </article>
  `).join('');

  root.innerHTML = `
    <section class="content-panel">
      <div class="panel-header">
        <div>
          <h2>Resultados para "${state.searchQuery}"</h2>
          <p class="panel-meta">${hits.length} recursos encontrados en toda la plataforma</p>
        </div>
        <button class="filter-pill" onclick="navigateTo('home')">Cerrar búsqueda</button>
      </div>
      ${hits.length > 0
        ? `<div class="cards-grid">${cards}</div>`
        : `<div class="empty-box"><h3>Sin coincidencias</h3><p>Pruebe con otro contenido gramatical o vocabulario (ejemplo: Present Simple, Past Continuous, Passive Voice, Listening).</p></div>`}
    </section>
  `;
}

document.addEventListener('DOMContentLoaded', initPortal);
