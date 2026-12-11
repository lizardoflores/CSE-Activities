/* ==========================================================================
   English Department · Modular Educational Portal Controller
   ========================================================================== */

let MENU_CONFIG = null;
const COURSES_CACHE = {};

const state = {
  view: 'home',
  courseSlug: null,
  unitSlug: null,
  filterType: 'all',
  searchQuery: ''
};

const TYPE_LABELS = {
  all: 'All',
  exercise: 'Exercises',
  game: 'Games',
  video: 'Videos',
  summary: 'Guides',
  reference: 'Reference',
  pdf: 'PDF Guide',
  link: 'Resources'
};

const TYPE_ICONS = {
  all: 'fa-layer-group',
  exercise: 'fa-pen-to-square',
  game: 'fa-gamepad',
  video: 'fa-circle-play',
  summary: 'fa-book-open',
  reference: 'fa-bookmark',
  pdf: 'fa-file-pdf',
  link: 'fa-arrow-up-right-from-square'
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
    if (tEl && MENU_CONFIG.site.title) tEl.textContent = MENU_CONFIG.site.title;
    if (sEl && MENU_CONFIG.site.subtitle) sEl.textContent = MENU_CONFIG.site.subtitle;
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
      '<div class="empty-box"><h3>Unable to load menu configuration</h3><p>Please verify that <code>data/menu.json</code> exists and contains valid JSON.</p></div>';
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
  let html = `<button class="tab-button" data-slug="home" onclick="navigateTo('home')"><i class="fa-solid fa-house"></i> Home</button>`;

  for (const item of (MENU_CONFIG.menu || [])) {
    const isHighlighted = Boolean(item.highlighted);
    const icon = item.slug === 'listening-practice'
      ? 'fa-headphones'
      : (item.slug === 'tenses' ? 'fa-clock' : 'fa-graduation-cap');
    html += `
      <button class="tab-button ${isHighlighted ? 'listening-pill' : ''}"
              data-slug="${item.slug}"
              onclick="navigateTo('${item.slug}')"
              title="${escapeHtml(item.label)}">
        <i class="fa-solid ${icon}"></i> ${escapeHtml(item.label)}
      </button>
    `;
  }
  nav.innerHTML = html;
}

function updateActiveMenu() {
  document.querySelectorAll('.tab-button').forEach(btn => {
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

function toggleAccordion(btn) {
  const item = btn.closest('.accordion-item');
  if (item) {
    item.classList.toggle('active');
  }
}

function toggleFlipCard(card) {
  card.classList.toggle('flipped');
}

function checkQuickDrill() {
  document.querySelectorAll('.edu-input[data-answer]').forEach(input => {
    const expected = input.getAttribute('data-answer').trim().toLowerCase();
    const actual = input.value.trim().toLowerCase();
    input.classList.remove('is-correct', 'is-incorrect');
    if (actual === expected) {
      input.classList.add('is-correct');
    } else {
      input.classList.add('is-incorrect');
    }
  });
}

function renderInteractiveReferenceTools() {
  const cards = [
    { base: 'Go', past: 'Went', participle: 'Gone' },
    { base: 'Write', past: 'Wrote', participle: 'Written' },
    { base: 'Take', past: 'Took', participle: 'Taken' },
    { base: 'Speak', past: 'Spoke', participle: 'Spoken' }
  ];

  const flipHtml = cards.map(c => `
    <div class="flip-card" onclick="toggleFlipCard(this)">
      <div class="flip-card-inner">
        <div class="flip-card-front">
          <span class="flip-card-label"><i class="fa-solid fa-rotate"></i> Base Form</span>
          <span class="flip-card-term">${c.base}</span>
        </div>
        <div class="flip-card-back">
          <span class="flip-card-label">Past Simple / Past Participle</span>
          <span class="flip-card-term">${c.past} / ${c.participle}</span>
        </div>
      </div>
    </div>
  `).join('');

  return `
    <div class="interactive-widget">
      <h3><i class="fa-solid fa-clone"></i> Irregular Verbs Flipcards (Click to Flip)</h3>
      <div class="flipcards-grid">${flipHtml}</div>

      <h3 style="margin-top: 28px;"><i class="fa-solid fa-spell-check"></i> Quick Grammar Check</h3>
      <table class="edu-table">
        <thead>
          <tr>
            <th>Base Form</th>
            <th>Past Simple</th>
            <th>Past Participle</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>See</strong></td>
            <td><input type="text" class="edu-input" data-answer="saw" placeholder="Past Simple..." /></td>
            <td><input type="text" class="edu-input" data-answer="seen" placeholder="Past Participle..." /></td>
          </tr>
          <tr>
            <td><strong>Begin</strong></td>
            <td><input type="text" class="edu-input" data-answer="began" placeholder="Past Simple..." /></td>
            <td><input type="text" class="edu-input" data-answer="begun" placeholder="Past Participle..." /></td>
          </tr>
        </tbody>
      </table>
      <button class="action-btn" onclick="checkQuickDrill()"><i class="fa-solid fa-check-double"></i> Check Answers</button>
    </div>
  `;
}

function renderHomeDashboard(root) {
  const homeCfg = MENU_CONFIG.home || {};
  const welcomeParagraphs = homeCfg.welcomeParagraphs || [
    'Interactive practice platform by the English Department.'
  ];
  const welcomeHtml = welcomeParagraphs.map(p => `<p>${escapeHtml(p)}</p>`).join('');

  const cardsHtml = (MENU_CONFIG.menu || []).map(item => {
    const course = COURSES_CACHE[item.slug];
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
      <article class="course-card" onclick="navigateTo('${item.slug}')">
        <div>
          <div class="course-card-head">
            <div>
              <div class="course-card-title">${escapeHtml(item.label)}</div>
              <div class="course-card-en">${escapeHtml(item.levelGroup || '')}</div>
            </div>
            ${item.cefr ? `<span class="cefr-pill">CEFR ${escapeHtml(item.cefr)}</span>` : ''}
          </div>
          <div class="unit-chips-preview">${unitsPreview}</div>
        </div>
        <div class="course-card-foot">
          <span><i class="fa-solid fa-folder-open"></i> ${totalResources} activities</span>
          <span>Explore <i class="fa-solid fa-arrow-right"></i></span>
        </div>
      </article>
    `;
  }).join('');

  root.innerHTML = `
    <section class="hero-card">
      <span class="hero-tag"><i class="fa-solid fa-sparkles"></i> ${escapeHtml(homeCfg.tag || 'English Department')}</span>
      <h2>${escapeHtml(homeCfg.heading || 'English Activities Portal')}</h2>
      ${welcomeHtml}
    </section>

    <div class="section-bar">
      <h2><i class="fa-solid fa-layer-group"></i> Courses &amp; Practice Areas</h2>
      <span>Select a grade level from the top navigation bar or the cards below</span>
    </div>

    <section class="courses-grid">
      ${cardsHtml}
    </section>

    ${renderInteractiveReferenceTools()}
  `;
}

function renderCourseWorkspace(root) {
  const course = COURSES_CACHE[state.courseSlug];
  if (!course) return renderHomeDashboard(root);

  const hasUnits = Array.isArray(course.units) && course.units.length > 0;

  if (!hasUnits) {
    const flatItems = flattenSectionsItems(course.sections);
    const filterBar = renderFilterBar(flatItems);
    const introHtml = course.description
      ? `<div class="section-intro-banner"><i class="fa-solid fa-circle-info"></i> ${escapeHtml(course.description)}</div>`
      : '';
    const body = state.filterType === 'all'
      ? renderTopicAccordions(course.sections)
      : renderResourceGrid(flatItems, state.filterType);

    root.innerHTML = `
      <section class="content-panel">
        <div class="panel-header">
          <div>
            <h2>${escapeHtml(course.label)}</h2>
            <p class="panel-meta">${escapeHtml(course.levelGroup || '')} · ${flatItems.length} activities available</p>
          </div>
          ${filterBar}
        </div>
        ${introHtml}
        ${body}
      </section>
    `;
    return;
  }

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
        <h3>No activities published in this unit</h3>
        <p>Resources for <strong>${escapeHtml(course.label)} · ${escapeHtml(activeUnit.shortTitle)}</strong> have not been added yet.</p>
      </div>
    `;
  } else if (state.filterType === 'all') {
    mainBody = renderTopicAccordions(activeUnit.sections);
  } else {
    mainBody = renderResourceGrid(unitItems, state.filterType);
  }

  root.innerHTML = `
    <div class="course-layout">
      <aside class="units-sidebar">
        <div class="sidebar-top">
          <h2>${escapeHtml(course.label)}</h2>
          <p>${escapeHtml(course.levelGroup || '')}${course.cefr ? ` · CEFR ${escapeHtml(course.cefr)}` : ''}</p>
        </div>
        <ul class="units-menu">${sidebarItems}</ul>
      </aside>

      <section class="content-panel">
        <div class="panel-header">
          <div>
            <h2>${escapeHtml(course.label)} · ${escapeHtml(activeUnit.shortTitle)}</h2>
            <p class="panel-meta">${unitItems.length} resources available in this unit (click any topic box to expand)</p>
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

/* Collapsible Chromatic Accordions - ALL START CLOSED (no .active class) */
function renderTopicAccordions(sections) {
  return (sections || []).map((sec, idx) => {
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
            <span class="video-badge"><i class="fa-solid fa-play"></i> Video</span>
            <a href="${escapeHtml(v.url)}" target="_blank" rel="noopener noreferrer">Open on YouTube <i class="fa-solid fa-arrow-up-right-from-square"></i></a>
          </div>
        </div>
      `;
    }).join('') + `</div>` : '';

    const notesHtml = notes.map(n => `
      <div class="note-card">
        <div class="note-card-title"><i class="fa-solid fa-lightbulb"></i> ${escapeHtml(n.title || 'Grammar Note')}</div>
        ${(n.lines || []).map(line => `<p>${escapeHtml(line)}</p>`).join('')}
      </div>
    `).join('');

    const linksHtml = links.length > 0 ? `<div class="cards-grid">` + links.map(r => {
      const typeKey = r.type || 'link';
      const icon = TYPE_ICONS[typeKey] || 'fa-link';
      return `
        <article class="resource-card">
          <div class="res-card-top">
            <span class="res-type-badge type-${escapeHtml(typeKey)}"><i class="fa-solid ${icon}"></i> ${TYPE_LABELS[typeKey] || 'Resource'}</span>
            <span class="res-topic-tag" title="${escapeHtml(sec.heading || '')}">${escapeHtml(sec.heading || '')}</span>
          </div>
          <a class="res-card-link" href="${escapeHtml(r.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(r.title)} <i class="fa-solid fa-arrow-up-right-from-square"></i></a>
        </article>
      `;
    }).join('') + `</div>` : '';

    const headingText = sec.heading || `Topic Section ${idx + 1}`;
    const totalCount = videos.length + notes.length + links.length;

    return `
      <div class="accordion-item">
        <button type="button" class="accordion-header" onclick="toggleAccordion(this)">
          <span><i class="fa-solid fa-folder-closed"></i> ${escapeHtml(headingText)} (${totalCount})</span>
          <i class="fa-solid fa-chevron-down"></i>
        </button>
        <div class="accordion-body">
          ${videosHtml}
          ${notesHtml}
          ${linksHtml}
        </div>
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
  const types = Object.keys(TYPE_LABELS).filter(t => counts[t] > 0);
  if (types.length <= 2) return '';

  return `<div class="filter-group">` + types.map(t => `
    <button class="filter-pill ${state.filterType === t ? 'active' : ''}" onclick="applyTypeFilter('${t}')">
      <i class="fa-solid ${TYPE_ICONS[t] || 'fa-filter'}"></i> ${TYPE_LABELS[t]} (${counts[t]})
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
    return `<div class="empty-box"><p>No resources found in this category.</p></div>`;
  }
  return `<div class="cards-grid">` + list.map(r => {
    const typeKey = r.type || 'link';
    const icon = TYPE_ICONS[typeKey] || 'fa-link';
    return `
      <article class="resource-card">
        <div class="res-card-top">
          <span class="res-type-badge type-${escapeHtml(typeKey)}"><i class="fa-solid ${icon}"></i> ${TYPE_LABELS[typeKey] || 'Resource'}</span>
          <span class="res-topic-tag" title="${escapeHtml(r.topic)}">${escapeHtml(r.topic)}</span>
        </div>
        <a class="res-card-link" href="${escapeHtml(r.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(r.title)} <i class="fa-solid fa-arrow-up-right-from-square"></i></a>
      </article>
    `;
  }).join('') + `</div>`;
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

  const cards = hits.slice(0, 90).map(h => {
    const typeKey = h.type || 'link';
    const icon = TYPE_ICONS[typeKey] || 'fa-link';
    return `
      <article class="resource-card">
        <div class="res-card-top">
          <span class="res-type-badge type-${escapeHtml(typeKey)}"><i class="fa-solid ${icon}"></i> ${TYPE_LABELS[typeKey] || 'Resource'}</span>
          <span class="res-topic-tag" title="${escapeHtml(h.place)}">${escapeHtml(h.place)}</span>
        </div>
        <a class="res-card-link" href="${escapeHtml(h.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(h.title)} <i class="fa-solid fa-arrow-up-right-from-square"></i></a>
        <div class="res-card-foot">
          <span>Topic: ${escapeHtml(h.topic)}</span>
          <a href="#${escapeHtml(h.hash)}">Go to unit <i class="fa-solid fa-arrow-right"></i></a>
        </div>
      </article>
    `;
  }).join('');

  root.innerHTML = `
    <section class="content-panel">
      <div class="panel-header">
        <div>
          <h2>Results for "${escapeHtml(state.searchQuery)}"</h2>
          <p class="panel-meta">${hits.length} resources found across the platform</p>
        </div>
        <button class="filter-pill" onclick="navigateTo('home')"><i class="fa-solid fa-xmark"></i> Close search</button>
      </div>
      ${hits.length > 0
        ? `<div class="cards-grid">${cards}</div>`
        : `<div class="empty-box"><h3>No matches found</h3><p>Try another grammar topic or vocabulary keyword (e.g., Present Simple, Past Continuous, Passive Voice, Listening).</p></div>`}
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
