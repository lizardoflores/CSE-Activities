/* ==========================================================================
   Colegio Sebastián Elcano de San Bernardo · Departamento de Inglés
   Controlador modular basado en data/menu.json + JSON individuales por curso
   ========================================================================== */

let MENU_CONFIG = null;
const COURSES_CACHE = {};

const state = {
  view: 'home',         // 'home' | 'course' | 'search'
  courseSlug: null,
  unitSlug: null,
  filterType: 'all',    // 'all' | 'exercise' | 'game' | 'video' | 'summary' | 'link'
  searchQuery: ''
};

const TYPE_LABELS = {
  all: 'Todo',
  exercise: 'Ejercicios',
  game: 'Juegos',
  video: 'Videos',
  summary: 'Guías / Resumen',
  link: 'Recursos'
};

async function fetchJsonWithFallback(path, fallbackGetter) {
  try {
    const res = await fetch(path, { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return await res.json();
  } catch (err) {
    const fallback = fallbackGetter ? fallbackGetter() : null;
    if (fallback) return fallback;
    throw err;
  }
}

async function loadMenuConfig() {
  MENU_CONFIG = await fetchJsonWithFallback(
    'data/menu.json',
    () => window.OFFLINE_PORTAL_BUNDLE && window.OFFLINE_PORTAL_BUNDLE.menuData
  );
  if (MENU_CONFIG && MENU_CONFIG.site) {
    const tEl = document.getElementById('site-title');
    const sEl = document.getElementById('site-subtitle');
    const lEl = document.getElementById('site-logo-img');
    if (tEl && MENU_CONFIG.site.title) tEl.textContent = MENU_CONFIG.site.title;
    if (sEl && MENU_CONFIG.site.subtitle) sEl.textContent = MENU_CONFIG.site.subtitle;
    if (lEl && MENU_CONFIG.site.logo) lEl.src = MENU_CONFIG.site.logo;
  }
}

async function loadCourseData(slug) {
  if (COURSES_CACHE[slug]) return COURSES_CACHE[slug];
  const menuEntry = (MENU_CONFIG.menu || []).find(m => m.slug === slug);
  if (!menuEntry) return null;

  const data = await fetchJsonWithFallback(
    menuEntry.file,
    () => window.OFFLINE_PORTAL_BUNDLE && window.OFFLINE_PORTAL_BUNDLE.courses && window.OFFLINE_PORTAL_BUNDLE.courses[slug]
  );
  COURSES_CACHE[slug] = data;
  return data;
}

async function preloadAllCourses() {
  if (!MENU_CONFIG || !MENU_CONFIG.menu) return;
  await Promise.all(
    MENU_CONFIG.menu.map(item => loadCourseData(item.slug).catch(() => null))
  );
}

async function initPortal() {
  try {
    await loadMenuConfig();
  } catch (err) {
    document.getElementById('app-root').innerHTML =
      '<div class="empty-box"><h3>No se pudo cargar la configuración del menú</h3><p>Verifique que <code>data/menu.json</code> exista y tenga formato JSON válido.</p></div>';
    return;
  }

  renderTopMenu();
  await preloadAllCourses();
  await syncStateWithHash();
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

  for (const item of (MENU_CONFIG.menu || [])) {
    const isHighlighted = Boolean(item.highlighted);
    const subTag = !isHighlighted && item.title ? `<span class="nav-badge-en">(${item.title})</span>` : '';
    html += `
      <button class="nav-item-btn ${isHighlighted ? 'listening-pill' : ''}"
              data-slug="${item.slug}"
              onclick="navigateTo('${item.slug}')">
        ${item.label} ${subTag}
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

async function syncStateWithHash() {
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
  const menuEntry = (MENU_CONFIG.menu || []).find(m => m.slug === courseSlug);

  if (!menuEntry) {
    state.view = 'home';
    updateActiveMenu();
    renderView();
    return;
  }

  const courseData = await loadCourseData(courseSlug);
  if (!courseData) {
    state.view = 'home';
    updateActiveMenu();
    renderView();
    return;
  }

  state.view = 'course';
  state.courseSlug = courseSlug;
  state.filterType = 'all';

  if (courseData.units && courseData.units.length > 0) {
    if (unitSlug && courseData.units.some(u => u.slug === unitSlug)) {
      state.unitSlug = unitSlug;
    } else {
      const firstPopulated = courseData.units.find(u => countUnitItems(u) > 0) || courseData.units[0];
      state.unitSlug = firstPopulated.slug;
    }
  } else {
    state.unitSlug = null;
  }

  updateActiveMenu();
  renderView();
}

function flattenSectionsItems(sections) {
  const items = [];
  for (const sec of (sections || [])) {
    for (const item of (sec.items || [])) {
      if (item.type === 'note') continue;
      items.push({ ...item, topic: sec.heading || 'General' });
    }
  }
  return items;
}

function countUnitItems(unit) {
  return flattenSectionsItems(unit.sections).length;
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
  const homeCfg = MENU_CONFIG.home || {};
  const welcomeParagraphs = homeCfg.welcomeParagraphs || [
    'Plataforma de práctica interactiva del Departamento de Inglés del Colegio Sebastián Elcano.'
  ];
  const welcomeHtml = welcomeParagraphs.map(p => `<p>${escapeHtml(p)}</p>`).join('');
  const logoSrc = (MENU_CONFIG.site && MENU_CONFIG.site.logo) || 'logo.png';

  const cardsHtml = (MENU_CONFIG.menu || []).map(item => {
    const course = COURSES_CACHE[item.slug];
    const isHighlighted = Boolean(item.highlighted);
    const hasUnits = course && Array.isArray(course.units) && course.units.length > 0;

    let totalResources = 0;
    let unitsPreview = '';

    if (course) {
      if (hasUnits) {
        totalResources = course.units.reduce((sum, u) => sum + countUnitItems(u), 0);
        unitsPreview = course.units.map(u => {
          const count = countUnitItems(u);
          return `<span class="unit-chip ${count > 0 ? '' : 'muted'}">${escapeHtml(u.shortTitle)}</span>`;
        }).join('');
      } else {
        totalResources = flattenSectionsItems(course.sections).length;
        unitsPreview = (course.sections || []).map(s =>
          `<span class="unit-chip">${escapeHtml(s.heading)}</span>`
        ).join('');
      }
    }

    return `
      <article class="course-card ${isHighlighted ? 'listening-card' : ''}" onclick="navigateTo('${item.slug}')">
        <div>
          <div class="course-card-head">
            <div>
              <div class="course-card-title">${escapeHtml(item.label)}</div>
              <div class="course-card-en">${escapeHtml(item.title || '')} · ${escapeHtml(item.levelGroup || '')}</div>
            </div>
            ${item.cefr ? `<span class="cefr-pill">MCER ${escapeHtml(item.cefr)}</span>` : ''}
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
        <span class="hero-tag">${escapeHtml(homeCfg.tag || 'Colegio Sebastián Elcano · San Bernardo')}</span>
        <h2>${escapeHtml(homeCfg.heading || 'English Activities Portal')}</h2>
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
  const course = COURSES_CACHE[state.courseSlug];
  if (!course) return renderHomeDashboard(root);

  const hasUnits = Array.isArray(course.units) && course.units.length > 0;

  // Vista sin unidades laterales (ej. Listening Practice)
  if (!hasUnits) {
    const flatItems = flattenSectionsItems(course.sections);
    const filterBar = renderFilterBar(flatItems);
    const introHtml = course.description
      ? `<div class="section-intro-banner">${escapeHtml(course.description)}</div>`
      : '';
    const body = state.filterType === 'all'
      ? renderTopicSections(course.sections)
      : renderResourceGrid(flatItems, state.filterType);

    root.innerHTML = `
      <section class="content-panel">
        <div class="panel-header">
          <div>
            <h2>${escapeHtml(course.label)} (${escapeHtml(course.title)})</h2>
            <p class="panel-meta">${escapeHtml(course.levelGroup || '')} · ${flatItems.length} actividades disponibles</p>
          </div>
          ${filterBar}
        </div>
        ${introHtml}
        ${body}
      </section>
    `;
    return;
  }

  // Vista de curso con barra lateral de unidades
  const activeUnit = course.units.find(u => u.slug === state.unitSlug) || course.units[0];
  const unitItems = flattenSectionsItems(activeUnit.sections);

  const sidebarItems = course.units.map(u => {
    const count = countUnitItems(u);
    return `
      <li>
        <button class="unit-nav-btn ${u.slug === activeUnit.slug ? 'active' : ''}"
                onclick="navigateTo('${course.slug}', '${u.slug}')">
          <span>${escapeHtml(u.shortTitle)}</span>
          <span class="unit-res-badge">${count}</span>
        </button>
      </li>
    `;
  }).join('');

  let mainBody = '';
  if (!activeUnit.sections || activeUnit.sections.length === 0) {
    mainBody = `
      <div class="empty-box">
        <h3>Unidad sin actividades publicadas</h3>
        <p>Los recursos de <strong>${escapeHtml(course.label)} · ${escapeHtml(activeUnit.shortTitle)}</strong> aún no se encuentran cargados en <code>data/${escapeHtml(course.slug)}.json</code>.</p>
      </div>
    `;
  } else if (state.filterType === 'all') {
    mainBody = renderTopicSections(activeUnit.sections);
  } else {
    mainBody = renderResourceGrid(unitItems, state.filterType);
  }

  root.innerHTML = `
    <div class="course-layout">
      <aside class="units-sidebar">
        <div class="sidebar-top">
          <h2>${escapeHtml(course.label)} (${escapeHtml(course.title)})</h2>
          <p>${escapeHtml(course.levelGroup || '')}${course.cefr ? ` · Nivel MCER ${escapeHtml(course.cefr)}` : ''}</p>
        </div>
        <ul class="units-menu">${sidebarItems}</ul>
      </aside>

      <section class="content-panel">
        <div class="panel-header">
          <div>
            <h2>${escapeHtml(course.label)} · ${escapeHtml(activeUnit.shortTitle)}</h2>
            <p class="panel-meta">${unitItems.length} recursos disponibles en esta unidad</p>
          </div>
          ${unitItems.length > 0 ? renderFilterBar(unitItems) : ''}
        </div>
        ${mainBody}
      </section>
    </div>
  `;
}

function extractYoutubeId(url) {
  const m = String(url || '').match(/(?:v=|\/embed\/|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : null;
}

function renderTopicSections(sections) {
  return (sections || []).map(sec => {
    const videos = [];
    const notes = [];
    const links = [];

    for (const item of (sec.items || [])) {
      if (item.type === 'video') {
        videos.push(item);
      } else if (item.type === 'note') {
        notes.push(item);
      } else {
        links.push(item);
      }
    }

    const videosHtml = videos.length > 0 ? `<div class="videos-stack">` + videos.map(v => {
      const ytId = extractYoutubeId(v.url);
      if (!ytId) return '';
      return `
        <div class="video-card">
          <div class="video-wrapper">
            <iframe src="https://www.youtube.com/embed/${ytId}" title="${escapeHtml(v.title)}" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>
          </div>
          <div class="video-footer">
            <span class="video-badge">Video</span>
            <a href="${escapeHtml(v.url)}" target="_blank" rel="noopener noreferrer">Abrir en YouTube ↗</a>
          </div>
        </div>
      `;
    }).join('') + `</div>` : '';

    const notesHtml = notes.map(n => `
      <div class="note-card">
        <div class="note-card-title">${escapeHtml(n.title || 'Nota gramatical')}</div>
        ${(n.lines || []).map(line => `<p>${escapeHtml(line)}</p>`).join('')}
      </div>
    `).join('');

    const linksHtml = links.length > 0 ? `<div class="cards-grid">` + links.map(r => `
      <article class="resource-card">
        <div class="res-card-top">
          <span class="res-type-badge type-${escapeHtml(r.type || 'link')}">${TYPE_LABELS[r.type] || 'Recurso'}</span>
          <span class="res-topic-tag" title="${escapeHtml(sec.heading || '')}">${escapeHtml(sec.heading || '')}</span>
        </div>
        <a class="res-card-link" href="${escapeHtml(r.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(r.title)} ↗</a>
      </article>
    `).join('') + `</div>` : '';

    return `
      <div class="topic-block">
        ${sec.heading ? `<h3 class="topic-heading">${escapeHtml(sec.heading)}</h3>` : ''}
        ${videosHtml}
        ${notesHtml}
        ${linksHtml}
      </div>
    `;
  }).join('');
}

function renderFilterBar(items) {
  if (!items || items.length === 0) return '';
  const counts = { all: items.length };
  for (const r of items) {
    counts[r.type] = (counts[r.type] || 0) + 1;
  }
  const types = ['all', 'exercise', 'game', 'video', 'summary', 'link'].filter(t => counts[t] > 0);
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

function renderResourceGrid(items, type) {
  const list = type === 'all' ? items : items.filter(r => r.type === type);
  if (list.length === 0) {
    return `<div class="empty-box"><p>No existen recursos en esta categoría.</p></div>`;
  }
  return `<div class="cards-grid">` + list.map(r => `
    <article class="resource-card">
      <div class="res-card-top">
        <span class="res-type-badge type-${escapeHtml(r.type || 'link')}">${TYPE_LABELS[r.type] || 'Recurso'}</span>
        <span class="res-topic-tag" title="${escapeHtml(r.topic)}">${escapeHtml(r.topic)}</span>
      </div>
      <a class="res-card-link" href="${escapeHtml(r.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(r.title)} ↗</a>
    </article>
  `).join('') + `</div>`;
}

function renderSearchResults(root) {
  const q = state.searchQuery.toLowerCase();
  const hits = [];

  for (const item of (MENU_CONFIG.menu || [])) {
    const course = COURSES_CACHE[item.slug];
    if (!course) continue;

    if (Array.isArray(course.units) && course.units.length > 0) {
      for (const u of course.units) {
        const uItems = flattenSectionsItems(u.sections);
        for (const r of uItems) {
          if (
            r.title.toLowerCase().includes(q) ||
            r.topic.toLowerCase().includes(q) ||
            u.shortTitle.toLowerCase().includes(q) ||
            course.label.toLowerCase().includes(q)
          ) {
            hits.push({
              ...r,
              place: `${course.label} · ${u.shortTitle}`,
              hash: `${course.slug}/${u.slug}`
            });
          }
        }
      }
    } else {
      const sItems = flattenSectionsItems(course.sections);
      for (const r of sItems) {
        if (
          r.title.toLowerCase().includes(q) ||
          r.topic.toLowerCase().includes(q) ||
          course.label.toLowerCase().includes(q)
        ) {
          hits.push({
            ...r,
            place: course.label,
            hash: course.slug
          });
        }
      }
    }
  }

  const cards = hits.slice(0, 90).map(h => `
    <article class="resource-card">
      <div class="res-card-top">
        <span class="res-type-badge type-${escapeHtml(h.type || 'link')}">${TYPE_LABELS[h.type] || 'Recurso'}</span>
        <span class="res-topic-tag" title="${escapeHtml(h.place)}">${escapeHtml(h.place)}</span>
      </div>
      <a class="res-card-link" href="${escapeHtml(h.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(h.title)} ↗</a>
      <div class="res-card-foot">
        <span>Tema: ${escapeHtml(h.topic)}</span>
        <a href="#${escapeHtml(h.hash)}">Ir a unidad →</a>
      </div>
    </article>
  `).join('');

  root.innerHTML = `
    <section class="content-panel">
      <div class="panel-header">
        <div>
          <h2>Resultados para "${escapeHtml(state.searchQuery)}"</h2>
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

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

document.addEventListener('DOMContentLoaded', initPortal);
