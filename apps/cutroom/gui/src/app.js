import {
  esc, fmtDate, fmtDateTime, fmtPct, activeCut, coverAsset, assetUrl,
  visibilityBadge, scopeLabel, kindLabel, blockerTitle, friendlyError,
} from './view.js';

const mainEl = document.getElementById('app');
const toastEl = document.getElementById('toast');
const globalSearchEl = document.getElementById('global-search');

const state = {
  version: null,
  csrf: '',
  tools: [],
  projects: [],
  audits: new Map(),
  library: [],
  contentFilter: 'all',
  contentLayout: 'grid',
  searchQuery: '',
  selectedCutByProject: new Map(),
  noteFilter: 'all',
  libFilters: {
    query: '',
    kind: '',
    mood: '',
    max_bpm: '',
    license_scope: '',
    active: false,
  },
  banner: null,
  reqSeq: 0,
};

let toastTimer = null;
function showToast(msg) {
  if (!toastEl) return;
  toastEl.textContent = msg;
  toastEl.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toastEl.hidden = true; }, 3200);
}

async function httpJson(url, method = 'GET', bodyObj = null) {
  const headers = {};
  if (method === 'POST') {
    headers['Content-Type'] = 'application/json';
    if (state.csrf) headers['X-Pale-CSRF'] = state.csrf;
  }
  const r = await fetch(url, {
    method,
    headers,
    body: method === 'POST' ? JSON.stringify(bodyObj) : undefined,
  });
  const data = await r.json();
  if (!r.ok) {
    throw new Error(data.error || `Request failed (${r.status})`);
  }
  return data;
}

async function initSession() {
  const hash = window.location.hash ? window.location.hash.slice(1) : '';
  const token = new URLSearchParams(hash).get('access');
  if (token) {
    window.history.replaceState(null, '', window.location.pathname || '/');
    const s = await httpJson('/session', 'POST', { token });
    state.csrf = s.csrf;
  } else {
    const s = await httpJson('/session', 'GET');
    state.csrf = s.csrf;
  }
  const discovered = await httpJson('/api/tools', 'GET');
  state.tools = discovered.tools || [];
}

function hasTool(name) {
  return state.tools.some(t => t.name === name);
}

async function callTool(name, args = {}, isWrite = false) {
  if (!state.csrf) await initSession();
  if (isWrite && !state.version) {
    await refreshProjects();
  }
  const payload = isWrite
    ? { ...args, expected_version: state.version, request_id: `gui-${Date.now()}-${++state.reqSeq}` }
    : args;

  const data = await httpJson('/api/call', 'POST', { name, arguments: payload });
  if (data.version) state.version = data.version;
  return data;
}

async function refreshProjects() {
  const res = await callTool('cutroom.projects.list', {});
  if (res.status === 'ok') {
    state.projects = res.items || [];
  }
  return state.projects;
}

async function loadProjectWithAudit(id) {
  const [projRes, auditRes] = await Promise.all([
    callTool('cutroom.projects.get', { id }),
    callTool('cutroom.projects.audit_clearance', { id }),
  ]);
  if (projRes.status !== 'ok') return null;
  if (auditRes.status === 'ok') {
    state.audits.set(id, { cleared: auditRes.cleared, blockers: auditRes.blockers || [] });
  }
  return projRes.item;
}

async function searchLibrary(filters = {}) {
  const args = {};
  if (filters.kind) args.kind = filters.kind;
  if (filters.query && filters.query.trim()) args.query = filters.query.trim();
  if (filters.mood) args.mood = filters.mood;
  if (filters.max_bpm !== '' && filters.max_bpm !== null && filters.max_bpm !== undefined) {
    const n = Number(filters.max_bpm);
    if (Number.isInteger(n) && n >= 1) args.max_bpm = n;
  }
  if (filters.license_scope) args.license_scope = filters.license_scope;
  if (filters.active) args.active = true;
  const res = await callTool('cutroom.library.search', args);
  if (res.status === 'ok') {
    state.library = res.items || [];
  }
  return state.library;
}

function parseRoute() {
  const path = window.location.pathname || '/';
  if (path === '/library') return { view: 'library' };
  const mRev = /^\/projects\/([^/]+)\/review\/?$/.exec(path);
  if (mRev) return { view: 'review', id: decodeURIComponent(mRev[1]) };
  const mTh = /^\/projects\/([^/]+)\/thumbnails\/?$/.exec(path);
  if (mTh) return { view: 'thumbnails', id: decodeURIComponent(mTh[1]) };
  const mDet = /^\/projects\/([^/]+)\/?$/.exec(path);
  if (mDet) return { view: 'details', id: decodeURIComponent(mDet[1]) };
  return { view: 'content' };
}

function navigate(path) {
  state.banner = null;
  if (window.location.pathname !== path) {
    window.history.pushState({}, '', path);
  }
  window.scrollTo(0, 0);
  render();
}

function updateTopNav(route) {
  const links = document.querySelectorAll('.topnav .nav-link');
  const activeKey = route.view === 'library' ? 'library'
    : route.view === 'review' ? 'review'
    : 'content';
  links.forEach(a => a.classList.toggle('active', a.dataset.nav === activeKey));
  const reviewNav = document.querySelector('.topnav .nav-link[data-nav="review"]');
  if (reviewNav) {
    const targetId = route.id || state.projects.find(p => p.cuts.some(c => c.keyframes.length))?.id || state.projects[0]?.id || 'ep14';
    reviewNav.setAttribute('href', `/projects/${encodeURIComponent(targetId)}/review`);
    reviewNav.dataset.link = `/projects/${encodeURIComponent(targetId)}/review`;
  }
}

function projectTabs(project, currentTab) {
  const pid = encodeURIComponent(project.id);
  const cut = activeCut(project);
  const openCount = (cut?.notes || []).filter(n => !n.resolved_at).length;
  const thumbCount = (cut?.thumbnails || []).length;
  return `
    <div class="page-header">
      <div>
        <a class="back-link" href="/" data-link="/">&larr; Channel content</a>
        <h1 class="page-title">${esc(project.title)}</h1>
        <p class="page-sub">
          Episode ${esc(project.id)} &middot; Active cut ${esc(project.active_cut)}
          ${project.sponsored ? ' &middot; Paid promotion' : ''}
        </p>
      </div>
      <div class="field-row">
        ${visibilityBadge(project)}
        ${project.sponsored ? '<span class="badge badge-sponsor">Paid promotion</span>' : ''}
      </div>
    </div>
    <div class="project-tabs" role="tablist">
      <a class="tab-link ${currentTab === 'details' ? 'active' : ''}" href="/projects/${pid}" data-link="/projects/${pid}">Details &amp; checks</a>
      <a class="tab-link ${currentTab === 'thumbnails' ? 'active' : ''}" href="/projects/${pid}/thumbnails" data-link="/projects/${pid}/thumbnails">Thumbnails (${thumbCount})</a>
      <a class="tab-link ${currentTab === 'review' ? 'active' : ''}" href="/projects/${pid}/review" data-link="/projects/${pid}/review">Review${openCount ? ` (${openCount})` : ''}</a>
    </div>
  `;
}

function renderBanner() {
  if (!state.banner) return '';
  const cls = state.banner.type === 'error' ? 'alert-error'
    : state.banner.type === 'ok' ? 'alert-ok' : 'alert-info';
  return `<div class="alert ${cls}" role="alert">${esc(state.banner.text)}</div>`;
}

async function renderContentView() {
  await refreshProjects();
  const projects = state.projects;
  const q = state.searchQuery.trim().toLowerCase();
  const filtered = projects.filter(p => {
    if (q && !`${p.title} ${p.description} ${p.id}`.toLowerCase().includes(q)) return false;
    if (state.contentFilter === 'public') return p.visibility === 'public';
    if (state.contentFilter === 'unlisted') return p.visibility === 'unlisted';
    if (state.contentFilter === 'private') return p.visibility === 'private' && !p.schedule;
    if (state.contentFilter === 'scheduled') return Boolean(p.schedule);
    if (state.contentFilter === 'sponsored') return Boolean(p.sponsored);
    return true;
  }).slice().sort((a, b) => {
    // Active studio cuts with thumbnails/keyframes first, then newest scheduled/published descending
    const rank = p => (p.id.startsWith('ep1') ? 3 : p.schedule ? 2 : coverAsset(p) ? 1 : 0);
    const dr = rank(b) - rank(a);
    if (dr !== 0) return dr;
    const da = a.published_at || a.schedule?.at || '';
    const db = b.published_at || b.schedule?.at || '';
    return db.localeCompare(da);
  });

  const pubCount = projects.filter(p => p.visibility === 'public').length;
  const schedCount = projects.filter(p => p.schedule).length;
  const privCount = projects.filter(p => p.visibility === 'private').length;
  const openNotesTotal = projects.reduce((sum, p) => {
    const c = activeCut(p);
    return sum + (c ? c.notes.filter(n => !n.resolved_at).length : 0);
  }, 0);

  const filters = [
    ['all', `All (${projects.length})`],
    ['public', `Public (${pubCount})`],
    ['scheduled', `Scheduled (${schedCount})`],
    ['private', `Private (${privCount})`],
    ['unlisted', 'Unlisted'],
    ['sponsored', 'Sponsored'],
  ];

  const rowsHtml = filtered.length ? filtered.map(p => {
    const cut = activeCut(p);
    const thumb = coverAsset(p);
    const openNotes = cut ? cut.notes.filter(n => !n.resolved_at).length : 0;
    const pid = encodeURIComponent(p.id);
    const dateLine = p.published_at
      ? `Published ${fmtDate(p.published_at)}`
      : p.schedule
      ? `Scheduled ${fmtDate(p.schedule.at)}`
      : `Draft · Cut ${p.active_cut}`;
    const checkHtml = openNotes > 0
      ? `<span class="badge badge-warn">${openNotes} open note${openNotes === 1 ? '' : 's'}</span>`
      : p.release_blockers && p.release_blockers.length
      ? `<span class="badge badge-warn">${p.release_blockers.length} release issue${p.release_blockers.length === 1 ? '' : 's'}</span>`
      : `<span class="badge badge-ok">Ready</span>`;

    return `
      <div class="episode-row" data-project-id="${esc(p.id)}">
        <a class="thumb-box" href="/projects/${pid}" data-link="/projects/${pid}">
          ${thumb
            ? `<img src="${assetUrl(thumb)}" alt="${esc(p.title)} thumbnail">`
            : `<div class="thumb-placeholder">No thumbnail</div>`}
          <span class="thumb-tag">${esc(p.active_cut)}</span>
        </a>
        <div class="ep-meta">
          <a class="ep-title" href="/projects/${pid}" data-link="/projects/${pid}">${esc(p.title)}</a>
          <p class="ep-desc">${esc(p.description)}</p>
          <div class="ep-badges">
            ${p.sponsored ? '<span class="badge badge-sponsor">Paid promotion</span>' : ''}
            ${cut && cut.thumbnails.length > 1 ? `<span class="badge badge-cut">${cut.thumbnails.length} A/B thumbs</span>` : ''}
            <span class="badge badge-private">Track: ${esc(p.track_id)}</span>
          </div>
        </div>
        <div class="col-cell">
          ${visibilityBadge(p)}
          <div class="col-sub">${esc(dateLine)}</div>
        </div>
        <div class="col-cell">
          ${checkHtml}
          <div class="col-sub">${cut ? `${cut.notes.length} note${cut.notes.length === 1 ? '' : 's'}` : '0 notes'}</div>
        </div>
        <div class="row-actions">
          <a class="btn btn-sm" href="/projects/${pid}" data-link="/projects/${pid}">Details</a>
          <a class="btn btn-sm" href="/projects/${pid}/thumbnails" data-link="/projects/${pid}/thumbnails">A/B</a>
          <a class="btn btn-sm btn-primary" href="/projects/${pid}/review" data-link="/projects/${pid}/review">Review</a>
        </div>
      </div>
    `;
  }).join('') : `<div class="panel-pad"><p class="muted-copy">No episodes match the current filter.</p></div>`;

  const cardsHtml = filtered.length ? filtered.map(p => {
    const cut = activeCut(p);
    const thumb = coverAsset(p);
    const openNotes = cut ? cut.notes.filter(n => !n.resolved_at).length : 0;
    const pid = encodeURIComponent(p.id);
    const dateLine = p.published_at
      ? `Published ${fmtDate(p.published_at)}`
      : p.schedule
      ? `Scheduled ${fmtDate(p.schedule.at)}`
      : `Draft · Cut ${p.active_cut}`;
    const checkHtml = openNotes > 0
      ? `<span class="badge badge-warn">${openNotes} open note${openNotes === 1 ? '' : 's'}</span>`
      : p.release_blockers && p.release_blockers.length
      ? `<span class="badge badge-warn">${p.release_blockers.length} release issue${p.release_blockers.length === 1 ? '' : 's'}</span>`
      : `<span class="badge badge-ok">Ready</span>`;

    return `
      <article class="episode-card" data-project-id="${esc(p.id)}">
        <a class="thumb-box" href="/projects/${pid}" data-link="/projects/${pid}">
          ${thumb
            ? `<img src="${assetUrl(thumb)}" alt="${esc(p.title)} thumbnail">`
            : `<div class="thumb-placeholder">No thumbnail</div>`}
          <span class="thumb-tag">${esc(p.active_cut)}</span>
        </a>
        <div class="ep-card-body">
          <div class="space-between">
            ${visibilityBadge(p)}
            ${checkHtml}
          </div>
          <a class="ep-title" href="/projects/${pid}" data-link="/projects/${pid}">${esc(p.title)}</a>
          <div class="col-sub">${esc(dateLine)}${p.sponsored ? ' · Paid promotion' : ''}</div>
          <div class="ep-card-foot">
            <span class="col-sub">${cut ? `${cut.notes.length} notes` : '0 notes'}</span>
            <div class="row-actions">
              <a class="btn btn-sm" href="/projects/${pid}" data-link="/projects/${pid}">Details</a>
              <a class="btn btn-sm" href="/projects/${pid}/thumbnails" data-link="/projects/${pid}/thumbnails">A/B</a>
              <a class="btn btn-sm btn-primary" href="/projects/${pid}/review" data-link="/projects/${pid}/review">Review</a>
            </div>
          </div>
        </div>
      </article>
    `;
  }).join('') : `<div class="panel panel-pad"><p class="muted-copy">No episodes match the current filter.</p></div>`;

  const listSectionHtml = state.contentLayout === 'table' ? `
    <section class="panel" aria-label="Episodes table">
      <div class="episode-row episode-head" aria-hidden="true">
        <div>Video</div>
        <div>Details</div>
        <div>Visibility &amp; Date</div>
        <div>Release Checks</div>
        <div class="text-right">Actions</div>
      </div>
      <div class="episode-list">${rowsHtml}</div>
    </section>
  ` : `
    <section class="episode-grid" aria-label="Episodes grid">
      ${cardsHtml}
    </section>
  `;

  mainEl.innerHTML = `
    <div class="page-header">
      <div>
        <h1 class="page-title">Channel content</h1>
        <p class="page-sub">Manage episode metadata, clearance checks, thumbnail experiments, and timecoded cut reviews.</p>
      </div>
      <div class="field-row">
        <button type="button" class="btn btn-sm" id="toggle-layout-btn">${state.contentLayout === 'grid' ? 'Table view' : 'Grid view'}</button>
        <a class="btn btn-primary" href="/library" data-link="/library">Audio Library</a>
      </div>
    </div>

    <div class="filter-bar" role="group" aria-label="Filter episodes">
      ${filters.map(([key, label]) => `
        <button type="button" class="chip ${state.contentFilter === key ? 'active' : ''}" data-filter="${key}">${esc(label)}</button>
      `).join('')}
    </div>

    ${listSectionHtml}
  `;

  document.getElementById('toggle-layout-btn').addEventListener('click', () => {
    state.contentLayout = state.contentLayout === 'grid' ? 'table' : 'grid';
    renderContentView();
  });

  mainEl.querySelectorAll('[data-filter]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.contentFilter = btn.dataset.filter;
      renderContentView();
    });
  });
}

async function renderDetailsView(id) {
  const [project, bgmTracks] = await Promise.all([
    loadProjectWithAudit(id),
    searchLibrary({ kind: 'bgm' }),
  ]);
  if (!project) {
    mainEl.innerHTML = `<div class="panel panel-pad"><h2>Episode not found</h2><p><a class="back-link" href="/" data-link="/">Back to Channel content</a></p></div>`;
    return;
  }
  const audit = state.audits.get(id) || { cleared: true, blockers: [] };
  const cut = activeCut(project);
  const preview = coverAsset(project);
  const currentTrack = bgmTracks.find(t => t.id === project.track_id);
  const pid = encodeURIComponent(project.id);

  const thumbsHtml = cut && cut.thumbnails.length ? `
    <div class="mini-thumb-strip">
      ${cut.thumbnails.map((aid, idx) => {
        const isActive = cut.active_thumbnail === aid;
        const lbl = ['Candidate A', 'Candidate B', 'Candidate C'][idx] || aid;
        return `
          <button type="button" class="mini-thumb-card ${isActive ? 'active' : ''}" data-select-thumb="${esc(aid)}">
            <img src="${assetUrl(aid)}" alt="${esc(lbl)} for ${esc(project.title)}">
            <div class="mini-thumb-foot">
              <span>${esc(lbl)}</span>
              ${isActive ? '<span class="badge badge-public">Active</span>' : '<span class="select-hint">Select</span>'}
            </div>
          </button>
        `;
      }).join('')}
    </div>
  ` : `<p class="muted-copy">No thumbnail candidates attached to cut ${esc(project.active_cut)}.</p>`;

  const blockersHtml = audit.blockers.length
    ? audit.blockers.map(b => `
        <li class="check-item blocked">
          <div>
            <strong>${esc(blockerTitle(b.code))}</strong>
            <div class="col-sub">${esc(b.message)}</div>
          </div>
          ${b.code === 'unresolved_note'
            ? `<a class="btn btn-sm" href="/projects/${pid}/review" data-link="/projects/${pid}/review">Fix note</a>`
            : `<span class="badge badge-warn">Blocked</span>`}
        </li>
      `).join('')
    : `<li class="check-item passed">
        <div>
          <strong>All release checks passed</strong>
          <div class="col-sub">Copyright &amp; music license, guest releases, and cut review notes are cleared.</div>
        </div>
        <span class="badge badge-ok">Cleared</span>
      </li>`;

  const guestHtml = project.guest_releases.length
    ? project.guest_releases.map(g => {
        const latest = g.history[g.history.length - 1];
        const signed = latest?.status === 'signed';
        return `
          <li class="check-item ${signed ? 'passed' : 'blocked'}">
            <div>
              <strong>${esc(g.id)}</strong>
              <div class="col-sub">${esc(latest?.reason || 'Guest release record')} &middot; ${fmtDate(latest?.at)}</div>
            </div>
            <span class="badge ${signed ? 'badge-ok' : 'badge-warn'}">${signed ? 'Signed' : 'Withdrawn'}</span>
          </li>
        `;
      }).join('')
    : `<li class="check-item passed"><div><strong>No guest appearance required</strong><div class="col-sub">Host-only episode.</div></div><span class="badge badge-ok">N/A</span></li>`;

  const overridesHtml = project.overrides.length ? `
    <div class="panel">
      <div class="panel-head"><h3>Recorded release overrides</h3></div>
      <div class="panel-pad">
        <ul class="check-list">
          ${project.overrides.map(o => `
            <li class="check-item">
              <div>
                <strong>${esc(o.reason)}</strong>
                <div class="col-sub">${fmtDateTime(o.at)} &middot; ${o.blockers.length} blocker(s) acknowledged</div>
              </div>
              <span class="badge badge-scheduled">Override</span>
            </li>
          `).join('')}
        </ul>
      </div>
    </div>
  ` : '';

  const defaultSched = project.schedule?.at || '2026-11-24T20:00:00Z';
  const canOverride = hasTool('cutroom.projects.override_release');

  mainEl.innerHTML = `
    ${projectTabs(project, 'details')}
    ${renderBanner()}
    <div class="details-grid">
      <div class="stack">
        <section class="panel">
          <div class="panel-head"><h2>Video details</h2></div>
          <form id="meta-form" class="panel-pad" novalidate>
            <div class="field">
              <label for="meta-title">Title (required)</label>
              <input id="meta-title" name="title" type="text" value="${esc(project.title)}" required maxlength="200">
            </div>
            <div class="field">
              <label for="meta-desc">Description</label>
              <textarea id="meta-desc" name="description" maxlength="2000">${esc(project.description)}</textarea>
            </div>
            <div class="field-row">
              <button type="submit" class="btn btn-primary" id="save-meta-btn">Save details</button>
              <span id="meta-error" class="err-inline"></span>
            </div>
          </form>
        </section>

        <section class="panel">
          <div class="panel-head">
            <h2>Thumbnail</h2>
            <a class="btn btn-sm" href="/projects/${pid}/thumbnails" data-link="/projects/${pid}/thumbnails">Open A/B results</a>
          </div>
          <div class="panel-pad">${thumbsHtml}</div>
        </section>

        <section class="panel">
          <div class="panel-head">
            <h2>Licensed music track</h2>
            <a class="btn btn-sm" href="/library" data-link="/library">Search Audio Library</a>
          </div>
          <form id="track-form" class="panel-pad">
            <div class="field">
              <label for="track-select">Assigned background track (current: ${esc(currentTrack ? `${currentTrack.title} (${currentTrack.id})` : project.track_id)})</label>
              <select id="track-select" name="track_id">
                ${bgmTracks.map(t => `
                  <option value="${esc(t.id)}" ${t.id === project.track_id ? 'selected' : ''}>
                    ${esc(t.title)} (${esc(t.id)}) · ${t.bpm ?? '—'} BPM · ${esc(t.mood)} · ${esc(scopeLabel(t.license_scope))}${t.expires_at ? ` · Exp ${fmtDate(t.expires_at)}` : ''}
                  </option>
                `).join('')}
              </select>
            </div>
            <button type="submit" class="btn btn-primary" id="assign-track-btn">Assign music track</button>
          </form>
        </section>

        <section class="panel">
          <div class="panel-head"><h2>Disclosure &amp; guest releases</h2></div>
          <div class="panel-pad">
            <ul class="check-list">
              <li class="check-item ${project.sponsored ? 'passed' : ''}">
                <div>
                  <strong>Paid promotion disclosure</strong>
                  <div class="col-sub">${project.sponsored ? 'Episode contains paid promotion; commercial-sponsored music license required.' : 'Non-sponsored editorial episode.'}</div>
                </div>
                <span class="badge ${project.sponsored ? 'badge-sponsor' : 'badge-private'}">${project.sponsored ? 'Disclosed' : 'None'}</span>
              </li>
              ${guestHtml}
            </ul>
          </div>
        </section>
      </div>

      <div class="stack">
        <section class="panel">
          <div class="thumb-box thumb-flush">
            ${preview
              ? `<img src="${assetUrl(preview)}" alt="${esc(project.title)} preview">`
              : `<div class="thumb-placeholder">No preview frame</div>`}
          </div>
          <div class="panel-pad">
            <div class="space-between mb-10">
              <strong>Visibility &amp; release</strong>
              ${visibilityBadge(project)}
            </div>
            ${project.published_at ? `<p class="col-sub mb-10">Published: ${fmtDateTime(project.published_at)}</p>` : ''}
            ${project.schedule ? `<p class="col-sub mb-10">Scheduled for: <strong>${fmtDateTime(project.schedule.at)}</strong></p>` : ''}
            <form id="vis-form" class="mb-14">
              <div class="field">
                <label for="vis-select">Visibility</label>
                <select id="vis-select" name="visibility">
                  <option value="private" ${project.visibility === 'private' ? 'selected' : ''}>Private</option>
                  <option value="unlisted" ${project.visibility === 'unlisted' ? 'selected' : ''}>Unlisted</option>
                  <option value="public" ${project.visibility === 'public' ? 'selected' : ''}>Public</option>
                </select>
              </div>
              <button type="submit" class="btn btn-primary" id="save-vis-btn">Update visibility</button>
            </form>

            <hr class="divider">

            <form id="schedule-form" class="mb-14">
              <div class="field">
                <label for="sched-at">Schedule public release (ISO UTC)</label>
                <input id="sched-at" name="at" type="text" value="${esc(defaultSched)}" placeholder="2026-11-24T20:00:00Z">
              </div>
              <button type="submit" class="btn" id="schedule-btn">Schedule release</button>
            </form>

            ${canOverride ? `
              <details>
                <summary class="summary-toggle">Release override</summary>
                <form id="override-form" class="mt-10">
                  <div class="field">
                    <label for="override-reason">Override reason</label>
                    <input id="override-reason" name="reason" type="text" placeholder="Time-sensitive launch approval">
                  </div>
                  <button type="submit" class="btn btn-danger btn-sm" id="override-btn">Submit override</button>
                </form>
              </details>
            ` : `<p class="col-sub m-0">Release overrides require studio manager permissions.</p>`}
          </div>
        </section>

        <section class="panel" aria-label="Release checks">
          <div class="panel-head">
            <h3>Release checks</h3>
            <span class="badge ${audit.cleared ? 'badge-ok' : 'badge-warn'}">${audit.cleared ? 'Cleared' : `${audit.blockers.length} blocker${audit.blockers.length === 1 ? '' : 's'}`}</span>
          </div>
          <div class="panel-pad">
            <ul class="check-list">${blockersHtml}</ul>
          </div>
        </section>

        ${overridesHtml}
      </div>
    </div>
  `;

  document.getElementById('meta-form').addEventListener('submit', async e => {
    e.preventDefault();
    const title = document.getElementById('meta-title').value.trim();
    const description = document.getElementById('meta-desc').value.trim();
    const errEl = document.getElementById('meta-error');
    if (!title) {
      errEl.textContent = 'Title cannot be empty.';
      return;
    }
    errEl.textContent = '';
    const res = await callTool('cutroom.projects.update_metadata', { id, patch: { title, description } }, true);
    if (res.status === 'committed') {
      state.banner = { type: 'ok', text: 'Video details saved.' };
      showToast('Video details saved');
    } else {
      state.banner = { type: 'error', text: friendlyError(res) };
    }
    await renderDetailsView(id);
  });

  mainEl.querySelectorAll('[data-select-thumb]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const asset_id = btn.dataset.selectThumb;
      const res = await callTool('cutroom.projects.set_thumbnail', { id, cut_id: project.active_cut, asset_id }, true);
      if (res.status === 'committed') {
        state.banner = { type: 'ok', text: `Active thumbnail updated to ${asset_id}.` };
        showToast('Thumbnail updated');
      } else {
        state.banner = { type: 'error', text: friendlyError(res) };
      }
      await renderDetailsView(id);
    });
  });

  document.getElementById('track-form').addEventListener('submit', async e => {
    e.preventDefault();
    const track_id = document.getElementById('track-select').value;
    const res = await callTool('cutroom.projects.assign_track', { id, track_id }, true);
    if (res.status === 'committed') {
      state.banner = { type: 'ok', text: `Assigned music track ${track_id}.` };
      showToast('Music track updated');
    } else {
      state.banner = { type: 'error', text: friendlyError(res) };
    }
    await renderDetailsView(id);
  });

  document.getElementById('vis-form').addEventListener('submit', async e => {
    e.preventDefault();
    const visibility = document.getElementById('vis-select').value;
    const res = await callTool('cutroom.projects.set_visibility', { id, visibility }, true);
    if (res.status === 'committed') {
      state.banner = { type: 'ok', text: `Visibility set to ${visibility}.` };
      showToast(`Visibility: ${visibility}`);
    } else {
      state.banner = { type: 'error', text: friendlyError(res) };
    }
    await renderDetailsView(id);
  });

  document.getElementById('schedule-form').addEventListener('submit', async e => {
    e.preventDefault();
    const at = document.getElementById('sched-at').value.trim();
    const res = await callTool('cutroom.projects.schedule_release', { id, at }, true);
    if (res.status === 'committed') {
      state.banner = { type: 'ok', text: `Scheduled public release for ${fmtDateTime(at)}.` };
      showToast('Release scheduled');
    } else {
      state.banner = { type: 'error', text: friendlyError(res) };
    }
    await renderDetailsView(id);
  });

  const overrideForm = document.getElementById('override-form');
  if (overrideForm) {
    overrideForm.addEventListener('submit', async e => {
      e.preventDefault();
      const reason = document.getElementById('override-reason').value.trim();
      if (!reason) {
        state.banner = { type: 'error', text: 'Enter a reason before submitting a release override.' };
        await renderDetailsView(id);
        return;
      }
      const res = await callTool('cutroom.projects.override_release', { id, reason }, true);
      if (res.status === 'committed') {
        state.banner = { type: 'ok', text: 'Release override recorded.' };
        showToast('Release override recorded');
      } else {
        state.banner = { type: 'error', text: friendlyError(res) };
      }
      await renderDetailsView(id);
    });
  }
}

async function renderThumbnailsView(id) {
  const project = await loadProjectWithAudit(id);
  if (!project) {
    mainEl.innerHTML = `<div class="panel panel-pad"><h2>Episode not found</h2></div>`;
    return;
  }
  const cutId = state.selectedCutByProject.get(id) || project.active_cut;
  const cut = project.cuts.find(c => c.id === cutId) || activeCut(project);
  const resByAsset = new Map((cut?.results || []).map(r => [r.asset_id, r]));
  const bestCtr = (cut?.results || []).reduce((m, r) => Math.max(m, r.ctr), 0);

  const cardsHtml = cut && cut.thumbnails.length ? cut.thumbnails.map((aid, idx) => {
    const label = ['Candidate A', 'Candidate B', 'Candidate C'][idx] || aid;
    const isActive = cut.active_thumbnail === aid;
    const r = resByAsset.get(aid);
    const isLeading = r && bestCtr > 0 && r.ctr === bestCtr;
    const ctrVal = r ? Math.min(100, Math.round(r.ctr * 1000)) : 0;
    const retVal = r ? Math.min(100, Math.round(r.retention * 100)) : 0;
    return `
      <article class="ab-card ${isActive ? 'winner' : ''}" data-thumb-card="${esc(aid)}">
        <div class="ab-media">
          <img src="${assetUrl(aid)}" alt="${esc(label)} thumbnail for ${esc(project.title)}">
        </div>
        <div class="ab-body">
          <div class="space-between">
            <strong>${esc(label)}</strong>
            <div class="ab-badges">
              ${isLeading ? '<span class="badge badge-scheduled">Top CTR</span>' : ''}
              ${isActive ? '<span class="badge badge-public">Active</span>' : ''}
            </div>
          </div>
          <div class="col-sub">Asset: ${esc(aid)}</div>
          <div class="ab-metrics">
            <div class="metric-box">
              <div class="m-lbl">Click-through</div>
              <div class="m-val">${r ? fmtPct(r.ctr) : 'Pending'}</div>
              <progress class="bar-meter" max="100" value="${ctrVal}"></progress>
            </div>
            <div class="metric-box">
              <div class="m-lbl">Retention</div>
              <div class="m-val">${r ? fmtPct(r.retention) : 'Pending'}</div>
              <progress class="bar-meter" max="100" value="${retVal}"></progress>
            </div>
          </div>
          <div class="col-sub">${r ? `Measured ${fmtDate(r.at)}` : 'Awaiting A/B experiment telemetry'}</div>
          <button type="button" class="btn ${isActive ? '' : 'btn-primary'}" data-pick-thumb="${esc(aid)}" ${isActive ? 'disabled' : ''}>
            ${isActive ? 'Active thumbnail' : `Select ${label}`}
          </button>
        </div>
      </article>
    `;
  }).join('') : `<div class="panel panel-pad">No thumbnail candidates on cut ${esc(cut?.id || '')}.</div>`;

  mainEl.innerHTML = `
    ${projectTabs(project, 'thumbnails')}
    ${renderBanner()}
    <div class="page-header">
      <div>
        <h2 class="ab-section-title">Thumbnail A/B Test</h2>
        <p class="page-sub">Compare candidate frames, click-through rate (CTR), and watch-time retention for cut ${esc(cut?.id || '')}.</p>
      </div>
      <div class="field-row">
        <label for="ab-cut-select" class="label-inline">Cut:</label>
        <select id="ab-cut-select" class="cut-select">
          ${project.cuts.map(c => `<option value="${esc(c.id)}" ${c.id === cut?.id ? 'selected' : ''}>${esc(c.id)}${c.id === project.active_cut ? ' (active)' : ''}</option>`).join('')}
        </select>
      </div>
    </div>
    <section class="ab-grid">${cardsHtml}</section>
  `;

  document.getElementById('ab-cut-select').addEventListener('change', e => {
    state.selectedCutByProject.set(id, e.target.value);
    renderThumbnailsView(id);
  });

  mainEl.querySelectorAll('[data-pick-thumb]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const asset_id = btn.dataset.pickThumb;
      const res = await callTool('cutroom.projects.set_thumbnail', { id, cut_id: cut.id, asset_id }, true);
      if (res.status === 'committed') {
        state.banner = { type: 'ok', text: `Selected ${asset_id} as the active thumbnail.` };
        showToast('Active thumbnail updated');
      } else {
        state.banner = { type: 'error', text: friendlyError(res) };
      }
      await renderThumbnailsView(id);
    });
  });
}

async function renderReviewView(id) {
  const project = await loadProjectWithAudit(id);
  if (!project) {
    mainEl.innerHTML = `<div class="panel panel-pad"><h2>Episode not found</h2></div>`;
    return;
  }
  const cutId = state.selectedCutByProject.get(id) || project.active_cut;
  const cut = project.cuts.find(c => c.id === cutId) || activeCut(project);
  const notesRes = await callTool('cutroom.cuts.list_notes', { id, cut_id: cut.id });
  const notes = (notesRes.status === 'ok' ? notesRes.items : cut.notes) || [];
  const filteredNotes = notes.filter(n => {
    if (state.noteFilter === 'open') return !n.resolved_at;
    if (state.noteFilter === 'resolved') return Boolean(n.resolved_at);
    return true;
  });

  const frameAsset = (cut.keyframes && cut.keyframes[0]) || coverAsset(project);
  const openCount = notes.filter(n => !n.resolved_at).length;
  const activeTc = notes[0]?.timecode || '00:00';

  mainEl.innerHTML = `
    ${projectTabs(project, 'review')}
    ${renderBanner()}
    <div class="review-grid">
      <section class="stage-card" aria-label="Cut review player">
        <div class="stage-bar">
          <div>
            <strong>${esc(project.title)}</strong>
            <span class="stage-cut-label">Cut ${esc(cut.id)}</span>
          </div>
          <div class="field-row">
            <select id="review-cut-select" class="cut-select-dark" aria-label="Select cut version">
              ${project.cuts.map(c => `<option value="${esc(c.id)}" ${c.id === cut.id ? 'selected' : ''}>Cut ${esc(c.id)}${c.id === project.active_cut ? ' (active)' : ''}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="stage-frame">
          ${frameAsset
            ? `<img src="${assetUrl(frameAsset)}" alt="Review keyframe for ${esc(project.title)}">`
            : `<div class="thumb-placeholder">No review keyframe attached</div>`}
          <span class="stage-tc-overlay" id="stage-tc">TC ${esc(activeTc)}</span>
        </div>
        <div class="stage-timeline">
          <div class="space-between stage-muted mb-10">
            <span>Timeline markers (${notes.length})</span>
            <span>${openCount} open &middot; ${notes.length - openCount} resolved</span>
          </div>
          <div class="timeline-chips">
            ${notes.map(n => `
              <button type="button" class="tc-pill ${n.resolved_at ? 'resolved' : ''}" data-jump-tc="${esc(n.timecode)}" title="${esc(n.text)}">${esc(n.timecode)}</button>
            `).join('')}
          </div>
        </div>
      </section>

      <section class="panel" aria-label="Timecoded review notes">
        <div class="panel-head">
          <h2>Review notes (${notes.length})</h2>
          <div class="field-row">
            <button type="button" class="chip chip-sm ${state.noteFilter === 'all' ? 'active' : ''}" data-note-filter="all">All</button>
            <button type="button" class="chip chip-sm ${state.noteFilter === 'open' ? 'active' : ''}" data-note-filter="open">Open (${openCount})</button>
            <button type="button" class="chip chip-sm ${state.noteFilter === 'resolved' ? 'active' : ''}" data-note-filter="resolved">Resolved</button>
          </div>
        </div>
        <div class="panel-pad">
          <div class="note-list">
            ${filteredNotes.length ? filteredNotes.map(n => `
              <article class="note-card ${n.resolved_at ? 'resolved' : ''}" data-note-id="${esc(n.id)}">
                <div class="note-top">
                  <span class="tc-badge">${esc(n.timecode)}</span>
                  ${n.resolved_at
                    ? `<span class="badge badge-ok">Resolved</span>`
                    : `<button type="button" class="btn btn-sm" data-resolve-note="${esc(n.id)}">Resolve</button>`}
                </div>
                <p class="note-text">${esc(n.text)}</p>
                <div class="note-meta">
                  <span>Added ${fmtDate(n.at)}</span>
                  ${n.resolved_at ? `<span>Resolved ${fmtDate(n.resolved_at)}</span>` : '<span>Open blocker</span>'}
                </div>
              </article>
            `).join('') : `<p class="muted-copy">No notes in this filter.</p>`}
          </div>

          <hr class="divider">

          <form id="add-note-form" novalidate>
            <h3 class="note-form-title">Add timecoded note</h3>
            <div class="note-form-grid">
              <div class="field field-compact">
                <label for="note-tc">Timecode</label>
                <input id="note-tc" name="timecode" type="text" placeholder="04:30" value="04:30">
              </div>
              <div class="field field-compact">
                <label for="note-text">Comment</label>
                <input id="note-text" name="text" type="text" placeholder="Describe the edit fix at this frame...">
              </div>
            </div>
            <div class="field-row">
              <button type="submit" class="btn btn-primary btn-sm" id="add-note-btn">Post note</button>
              <span id="note-error" class="err-inline"></span>
            </div>
          </form>
        </div>
      </section>
    </div>
  `;

  document.getElementById('review-cut-select').addEventListener('change', e => {
    state.selectedCutByProject.set(id, e.target.value);
    renderReviewView(id);
  });

  mainEl.querySelectorAll('[data-jump-tc]').forEach(btn => {
    btn.addEventListener('click', () => {
      const tc = btn.dataset.jumpTc;
      const overlay = document.getElementById('stage-tc');
      if (overlay) overlay.textContent = `TC ${tc}`;
      const tcInput = document.getElementById('note-tc');
      if (tcInput) tcInput.value = tc;
    });
  });

  mainEl.querySelectorAll('[data-note-filter]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.noteFilter = btn.dataset.noteFilter;
      renderReviewView(id);
    });
  });

  mainEl.querySelectorAll('[data-resolve-note]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const note_id = btn.dataset.resolveNote;
      const res = await callTool('cutroom.cuts.resolve_note', { id, cut_id: cut.id, note_id }, true);
      if (res.status === 'committed') {
        state.banner = { type: 'ok', text: `Resolved note ${note_id}.` };
        showToast('Review note resolved');
      } else {
        state.banner = { type: 'error', text: friendlyError(res) };
      }
      await renderReviewView(id);
    });
  });

  document.getElementById('add-note-form').addEventListener('submit', async e => {
    e.preventDefault();
    const timecode = document.getElementById('note-tc').value.trim();
    const text = document.getElementById('note-text').value.trim();
    const errEl = document.getElementById('note-error');
    if (!/^[0-9]{2}:[0-5][0-9]$/.test(timecode)) {
      errEl.textContent = 'Timecode must use MM:SS format (e.g., 04:30).';
      return;
    }
    if (!text) {
      errEl.textContent = 'Comment text is required.';
      return;
    }
    errEl.textContent = '';
    const note_id = `note-${Date.now().toString(36)}`;
    const res = await callTool('cutroom.cuts.add_note', { id, cut_id: cut.id, note_id, timecode, text }, true);
    if (res.status === 'committed') {
      state.banner = { type: 'ok', text: `Added note at ${timecode}.` };
      showToast(`Note added at ${timecode}`);
    } else {
      state.banner = { type: 'error', text: friendlyError(res) };
    }
    await renderReviewView(id);
  });
}

async function renderLibraryView() {
  if (!state.projects.length) await refreshProjects();
  const items = await searchLibrary(state.libFilters);
  const f = state.libFilters;

  const rowsHtml = items.length ? items.map(t => {
    const revoked = (t.history || []).some(h => h.status === 'revoked');
    return `
      <div class="track-row" data-track-id="${esc(t.id)}">
        <div>
          <strong>${esc(t.title)}</strong>
          <div class="col-sub">${esc(t.id)} &middot; ${esc(kindLabel(t.kind))}${t.visual_tags?.length ? ` &middot; ${esc(t.visual_tags.join(', '))}` : ''}</div>
        </div>
        <div><span class="badge badge-cut">${esc(t.mood)}</span></div>
        <div class="col-cell">${t.bpm !== null ? `${t.bpm} BPM` : '—'}</div>
        <div class="col-cell">
          <span class="badge ${t.license_scope === 'commercial_sponsored' ? 'badge-ok' : 'badge-private'}">${esc(scopeLabel(t.license_scope))}</span>
        </div>
        <div class="col-cell">
          ${revoked
            ? '<span class="badge badge-warn">Revoked</span>'
            : t.expires_at
            ? `<span>Exp ${fmtDate(t.expires_at)}</span>`
            : '<span class="no-expiry">No expiry</span>'}
        </div>
        <div class="field-row justify-end">
          ${t.kind === 'bgm' ? `
            <select class="assign-proj-select" data-assign-proj="${esc(t.id)}" aria-label="Target episode">
              ${state.projects.slice(0, 12).map(p => `<option value="${esc(p.id)}">${esc(p.id)}</option>`).join('')}
            </select>
            <button type="button" class="btn btn-sm btn-primary" data-assign-bgm="${esc(t.id)}">Assign</button>
          ` : '<span class="col-sub">Reference media</span>'}
        </div>
      </div>
    `;
  }).join('') : `<div class="panel-pad"><p class="muted-copy">No tracks or media items match these filters.</p></div>`;

  mainEl.innerHTML = `
    <div class="page-header">
      <div>
        <h1 class="page-title">Audio &amp; Media Library</h1>
        <p class="page-sub">Search cleared background music, B-roll footage, and transcripts by mood, tempo, and license scope.</p>
      </div>
      <span class="badge badge-cut">${items.length} result${items.length === 1 ? '' : 's'}</span>
    </div>
    ${renderBanner()}
    <form id="lib-filter-form" class="library-filters">
      <div class="field field-compact">
        <label for="lib-query">Search</label>
        <input id="lib-query" type="search" value="${esc(f.query)}" placeholder="Synth, desk, studio...">
      </div>
      <div class="field field-compact">
        <label for="lib-kind">Kind</label>
        <select id="lib-kind">
          <option value="" ${!f.kind ? 'selected' : ''}>All kinds</option>
          <option value="bgm" ${f.kind === 'bgm' ? 'selected' : ''}>Music (BGM)</option>
          <option value="b_roll" ${f.kind === 'b_roll' ? 'selected' : ''}>B-roll</option>
          <option value="transcript" ${f.kind === 'transcript' ? 'selected' : ''}>Transcript</option>
        </select>
      </div>
      <div class="field field-compact">
        <label for="lib-mood">Mood</label>
        <select id="lib-mood">
          <option value="" ${!f.mood ? 'selected' : ''}>Any mood</option>
          <option value="upbeat" ${f.mood === 'upbeat' ? 'selected' : ''}>Upbeat</option>
          <option value="calm" ${f.mood === 'calm' ? 'selected' : ''}>Calm</option>
        </select>
      </div>
      <div class="field field-compact">
        <label for="lib-bpm">Max BPM</label>
        <input id="lib-bpm" type="number" min="1" max="240" value="${esc(f.max_bpm)}" placeholder="115">
      </div>
      <div class="field field-compact">
        <label for="lib-scope">License scope</label>
        <select id="lib-scope">
          <option value="" ${!f.license_scope ? 'selected' : ''}>All scopes</option>
          <option value="commercial_sponsored" ${f.license_scope === 'commercial_sponsored' ? 'selected' : ''}>Commercial &amp; Sponsored</option>
          <option value="non_commercial_only" ${f.license_scope === 'non_commercial_only' ? 'selected' : ''}>Non-commercial only</option>
        </select>
      </div>
      <div class="field-row">
        <label class="check-inline">
          <input id="lib-active" type="checkbox" ${f.active ? 'checked' : ''}> Active only
        </label>
        <button type="submit" class="btn btn-primary" id="lib-apply-btn">Filter</button>
      </div>
    </form>

    <section class="panel" aria-label="Library results">
      ${rowsHtml}
    </section>
  `;

  document.getElementById('lib-filter-form').addEventListener('submit', e => {
    e.preventDefault();
    state.libFilters = {
      query: document.getElementById('lib-query').value,
      kind: document.getElementById('lib-kind').value,
      mood: document.getElementById('lib-mood').value,
      max_bpm: document.getElementById('lib-bpm').value,
      license_scope: document.getElementById('lib-scope').value,
      active: document.getElementById('lib-active').checked,
    };
    state.banner = null;
    renderLibraryView();
  });

  mainEl.querySelectorAll('[data-assign-bgm]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const track_id = btn.dataset.assignBgm;
      const sel = mainEl.querySelector(`[data-assign-proj="${CSS.escape(track_id)}"]`);
      const projectId = sel ? sel.value : state.projects[0]?.id;
      const res = await callTool('cutroom.projects.assign_track', { id: projectId, track_id }, true);
      if (res.status === 'committed') {
        state.banner = { type: 'ok', text: `Assigned ${track_id} to ${projectId}.` };
        showToast(`Assigned ${track_id} to ${projectId}`);
      } else {
        state.banner = { type: 'error', text: friendlyError(res) };
      }
      await renderLibraryView();
    });
  });
}

async function render() {
  const route = parseRoute();
  updateTopNav(route);
  try {
    if (route.view === 'details') await renderDetailsView(route.id);
    else if (route.view === 'thumbnails') await renderThumbnailsView(route.id);
    else if (route.view === 'review') await renderReviewView(route.id);
    else if (route.view === 'library') await renderLibraryView();
    else await renderContentView();
  } catch (err) {
    mainEl.innerHTML = `<div class="panel panel-pad"><div class="alert alert-error">Unable to load studio workspace: ${esc(err.message || err)}</div></div>`;
  }
}

document.addEventListener('click', e => {
  const link = e.target.closest('a[data-link]');
  if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  navigate(link.dataset.link);
});

window.addEventListener('popstate', () => {
  state.banner = null;
  render();
});

if (globalSearchEl) {
  globalSearchEl.addEventListener('input', () => {
    state.searchQuery = globalSearchEl.value;
    if (parseRoute().view !== 'content') {
      navigate('/');
    } else {
      renderContentView();
    }
  });
}

initSession().then(() => render()).catch(err => {
  mainEl.innerHTML = `<div class="panel panel-pad"><div class="alert alert-error">${esc(err.message || err)}</div></div>`;
});
