// ReelPulse Creator Studio — Instagram Professional Dashboard & Content Planner UI.
// All reads and writes go through the authenticated PALE Web Host (/api/call).
import { el } from '/shared/client.js';

const TOOLS = {
  postsList: 'reelpulse.posts.list',
  postsGet: 'reelpulse.posts.get',
  postsSearch: 'reelpulse.posts.search',
  commentsList: 'reelpulse.comments.list',
  sponsorsList: 'reelpulse.sponsors.list',
  sponsorsGet: 'reelpulse.sponsors.get',
  circlesGet: 'reelpulse.circles.get',
  analyticsSummary: 'reelpulse.analytics.summary',
  recommendSlots: 'reelpulse.recommend.slots',
  assetRead: 'reelpulse.asset.read',
  createDraft: 'reelpulse.posts.create_draft',
  updateDraft: 'reelpulse.posts.update_draft',
  schedule: 'reelpulse.posts.schedule',
  publish: 'reelpulse.posts.publish',
  setVisibility: 'reelpulse.posts.set_visibility',
  unpublish: 'reelpulse.posts.unpublish',
  commentHide: 'reelpulse.comments.hide',
  commentReply: 'reelpulse.comments.reply',
  commentPin: 'reelpulse.comments.pin',
  circlesUpdateMember: 'reelpulse.circles.update_member',
};

const SERIES_FALLBACK_PHOTO = {
  'slot-h-tue-brew': '/hist-brew.jpg',
  'slot-h-thu-bean': '/hist-bean.jpg',
  'slot-h-sat-kitchen': '/hist-kitchen.jpg',
  'slot-h-sun-cafe': '/hist-cafe.jpg',
  'slot-h-wed-myth': '/hist-myth.jpg',
  'slot-h-sat-trail': '/hist-trail.jpg',
};

const TZ = 'America/Los_Angeles';

const state = {
  csrf: '',
  tools: [],
  version: null,
  posts: [],
  sponsors: [],
  summary: null,
  slots: [],
  circles: null,
  query: '',
  gridFilter: 'all',
  commentFilter: 'all',
  slideIndex: 0,
  statusText: '',
  statusError: false,
  ticket: 0,
};

const hasTool = name => state.tools.some(t => t.name === name);

async function request(url, method = 'GET', bodyObj) {
  const res = await fetch(url, {
    method,
    headers: method === 'POST' ? { 'Content-Type': 'application/json', 'X-Pale-CSRF': state.csrf } : {},
    ...(method === 'POST' ? { body: JSON.stringify(bodyObj) } : {}),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

async function callTool(name, args = {}) {
  const payload = { ...args };
  const tool = state.tools.find(t => t.name === name);
  if (tool?.inputSchema?.properties?.expected_version && payload.expected_version === undefined) {
    payload.expected_version = state.version;
  }
  if (tool?.inputSchema?.properties?.request_id && !payload.request_id) {
    payload.request_id = 'web-' + crypto.randomUUID();
  }
  const out = await request('/api/call', 'POST', { name, arguments: payload });
  if (out.version !== undefined && out.version !== null) {
    state.version = out.version;
  }
  if (!['ok', 'committed', 'ready'].includes(out.status)) {
    const msg = out.message || out.error || out.status;
    throw Object.assign(new Error(msg), { code: out.status });
  }
  return out;
}

function fmtNum(n) {
  const v = Number(n || 0);
  if (v >= 1000000) return (v / 1000000).toFixed(1) + 'M';
  if (v >= 1000) return (v / 1000).toFixed(1) + 'K';
  return String(v);
}

function fmtPct(v) {
  return (Number(v || 0) * 100).toFixed(1) + '%';
}

function fmtDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('en-US', {
    timeZone: TZ,
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(d);
}

function coverUrlFor(post) {
  if (post.asset_ids && post.asset_ids.length > 0) {
    return '/' + encodeURIComponent(post.asset_ids[0]) + '.jpg';
  }
  if (post.slot_id && SERIES_FALLBACK_PHOTO[post.slot_id]) {
    return SERIES_FALLBACK_PHOTO[post.slot_id];
  }
  return null;
}

function parseRoute() {
  const p = location.pathname.replace(/\/+$/, '') || '/';
  if (p.startsWith('/posts/')) return { view: 'post', id: decodeURIComponent(p.slice(7)) };
  if (p === '/planner') return { view: 'planner' };
  if (p === '/sponsors') return { view: 'sponsors' };
  if (p === '/insights') return { view: 'insights' };
  if (p === '/circles') return { view: 'circles' };
  return { view: 'profile' };
}

function navigate(path) {
  if (location.pathname !== path) {
    history.pushState(null, '', path);
  }
  state.slideIndex = 0;
  renderCurrent().catch(setError);
}

function setStatus(msg, isErr = false) {
  state.statusText = msg;
  state.statusError = isErr;
  const elStatus = document.getElementById('rp-status');
  if (elStatus) {
    elStatus.textContent = msg;
    elStatus.dataset.error = isErr ? 'true' : 'false';
  }
}

function setError(err) {
  setStatus(err?.message || String(err), true);
}

async function refreshCore() {
  const disc = await request('/api/tools');
  state.tools = disc.tools || [];
  const listRes = state.query && hasTool(TOOLS.postsSearch)
    ? await callTool(TOOLS.postsSearch, { query: state.query })
    : await callTool(TOOLS.postsList, {});
  state.posts = listRes.items || [];
  const [spRes, sumRes, slotRes, circRes] = await Promise.all([
    hasTool(TOOLS.sponsorsList) ? callTool(TOOLS.sponsorsList, {}) : Promise.resolve({ items: [] }),
    hasTool(TOOLS.analyticsSummary) ? callTool(TOOLS.analyticsSummary, {}) : Promise.resolve({ summary: null }),
    hasTool(TOOLS.recommendSlots) ? callTool(TOOLS.recommendSlots, { limit: 20 }) : Promise.resolve({ items: [] }),
    hasTool(TOOLS.circlesGet) ? callTool(TOOLS.circlesGet, {}) : Promise.resolve({ circles: null }),
  ]);
  state.sponsors = spRes.items || [];
  state.summary = sumRes.summary || null;
  state.slots = slotRes.items || [];
  state.circles = circRes.circles || null;
}

function buildShell(route) {
  const navItems = [
    { id: 'profile', label: 'Profile', path: '/', count: state.posts.length },
    { id: 'planner', label: 'Planner', path: '/planner', count: state.posts.filter(p => p.status !== 'published').length },
    { id: 'sponsors', label: 'Brand Deals', path: '/sponsors', count: state.sponsors.length },
    { id: 'insights', label: 'Insights', path: '/insights', count: state.slots.length },
    { id: 'circles', label: 'Circles', path: '/circles', count: state.circles?.members?.length ?? 0 },
  ];

  const onLink = path => ev => {
    ev.preventDefault();
    navigate(path);
  };

  const searchInput = el('input', {
    type: 'search',
    class: 'rp-search',
    placeholder: 'Search posts or #tags...',
    value: state.query,
    'aria-label': 'Search posts',
    onkeydown: ev => {
      if (ev.key === 'Enter') {
        state.query = ev.target.value.trim();
        reloadAll();
      }
    },
  });

  const desktopHeader = el(
    'header',
    { class: 'rp-header' },
    el(
      'div',
      { class: 'rp-header-inner' },
      el(
        'a',
        { class: 'rp-brand', href: '/', onclick: onLink('/') },
        el('span', { class: 'rp-brand-icon', 'aria-hidden': 'true' }, 'R'),
        el('span', {}, 'ReelPulse')
      ),
      el(
        'div',
        { class: 'rp-search-wrap' },
        searchInput,
        state.query
          ? el('button', { type: 'button', class: 'btn small', onclick: () => { state.query = ''; reloadAll(); } }, 'Clear')
          : null
      ),
      el(
        'nav',
        { class: 'rp-nav', 'aria-label': 'Creator navigation' },
        ...navItems.map(item =>
          el(
            'a',
            {
              href: item.path,
              class: route.view === item.id || (route.view === 'post' && item.id === 'profile') ? 'active' : '',
              onclick: onLink(item.path),
            },
            item.label
          )
        )
      ),
      el(
        'div',
        { class: 'rp-header-actions' },
        hasTool(TOOLS.createDraft)
          ? el('button', { type: 'button', class: 'btn primary small', onclick: () => openCreateDialog() }, '+ Create')
          : null,
        el('button', { type: 'button', class: 'btn small', onclick: () => reloadAll() }, 'Refresh')
      )
    )
  );

  const statusBar = el(
    'div',
    { class: 'rp-status-bar' },
    el('p', { id: 'rp-status', class: 'rp-status', role: 'status', 'data-error': state.statusError ? 'true' : 'false' }, state.statusText || 'Up to date')
  );

  const mSearch = el('input', {
    type: 'search',
    class: 'rp-mobile-search',
    placeholder: 'Search posts or #tags...',
    value: state.query,
    'aria-label': 'Search posts',
    onkeydown: ev => {
      if (ev.key === 'Enter') {
        state.query = ev.target.value.trim();
        reloadAll();
      }
    },
  });

  const mobileHeader = el(
    'header',
    { class: 'rp-mobile-header' },
    el(
      'div',
      { class: 'rp-mobile-top' },
      el(
        'a',
        { class: 'rp-mobile-brand', href: '/', onclick: onLink('/') },
        el('span', { class: 'rp-brand-icon', 'aria-hidden': 'true' }, 'R'),
        el('span', {}, 'ReelPulse')
      ),
      el(
        'div',
        { class: 'rp-mobile-actions' },
        hasTool(TOOLS.createDraft)
          ? el('button', { type: 'button', class: 'btn primary small', onclick: () => openCreateDialog() }, '+ Create')
          : null,
        el('button', { type: 'button', class: 'btn small', onclick: () => reloadAll() }, 'Refresh')
      )
    ),
    el(
      'nav',
      { class: 'rp-mobile-nav', 'aria-label': 'Mobile navigation' },
      ...navItems.map(item =>
        el(
          'a',
          {
            href: item.path,
            class: route.view === item.id || (route.view === 'post' && item.id === 'profile') ? 'active' : '',
            onclick: onLink(item.path),
          },
          item.label
        )
      )
    ),
    mSearch
  );

  const main = el('main', { class: 'rp-main', id: 'rp-main' });
  const shell = el('div', { class: 'rp-shell' }, desktopHeader, mobileHeader, el('div', { class: 'rp-content' }, statusBar, main));
  return { shell, main };
}

function renderProfile(main) {
  document.title = '@averybrew · ReelPulse';
  const published = state.posts.filter(p => p.status === 'published');
  const totalViews = state.summary?.views ?? published.reduce((n, p) => n + (p.metrics?.views || 0), 0);
  const totalSaves = state.summary?.saves ?? published.reduce((n, p) => n + (p.metrics?.saves || 0), 0);
  const avgSave = totalViews > 0 ? totalSaves / totalViews : 0;

  const header = el(
    'section',
    { class: 'profile-header' },
    el(
      'div',
      { class: 'profile-avatar-ring' },
      el(
        'div',
        { class: 'profile-avatar-inner' },
        el('img', { src: '/coffee-cover-01.jpg', alt: 'Avery Vale profile avatar' })
      )
    ),
    el(
      'div',
      {},
      el(
        'div',
        { class: 'profile-info-top' },
        el('h1', { class: 'profile-handle' }, '@averybrew'),
        el('span', { class: 'badge' }, 'Creator Studio'),
        hasTool(TOOLS.createDraft)
          ? el('button', { type: 'button', class: 'btn primary small', onclick: () => openCreateDialog() }, '+ New Post')
          : null,
        el('button', { type: 'button', class: 'btn small', onclick: () => navigate('/planner') }, 'Planner')
      ),
      el(
        'ul',
        { class: 'profile-stats' },
        el('li', {}, el('strong', {}, String(state.posts.length)), 'posts'),
        el('li', {}, el('strong', {}, fmtNum(totalViews)), 'views'),
        el('li', {}, el('strong', {}, fmtPct(avgSave)), 'avg save rate')
      ),
      el('p', { class: 'profile-bio-name' }, 'Avery Vale'),
      el('p', { class: 'profile-bio-text' }, 'Home coffee brewing, burr grinder dial-ins, small-kitchen storage & weekend trail coffee. Pacific Time.')
    )
  );

  const filters = [
    ['all', 'All Posts'],
    ['published', 'Published'],
    ['scheduled', 'Scheduled'],
    ['draft', 'Drafts'],
    ['reel', 'Reels'],
    ['carousel', 'Carousels'],
  ];

  const filtered = state.posts
    .filter(p => {
      if (state.gridFilter === 'published' || state.gridFilter === 'scheduled' || state.gridFilter === 'draft') {
        return p.status === state.gridFilter;
      }
      if (state.gridFilter === 'reel' || state.gridFilter === 'carousel') {
        return p.format === state.gridFilter;
      }
      return true;
    })
    .slice()
    .sort((a, b) => Date.parse(b.published_at || b.scheduled_at || b.updated_at || 0) - Date.parse(a.published_at || a.scheduled_at || a.updated_at || 0));

  const tabs = el(
    'div',
    { class: 'grid-tabs' },
    el(
      'div',
      { class: 'tab-pills' },
      ...filters.map(([key, label]) =>
        el(
          'button',
          {
            type: 'button',
            class: 'tab-pill' + (state.gridFilter === key ? ' active' : ''),
            onclick: () => {
              state.gridFilter = key;
              renderCurrent().catch(setError);
            },
          },
          label
        )
      )
    ),
    el('small', { style: 'color: var(--muted)' }, `Showing ${filtered.length} of ${state.posts.length} posts`)
  );

  const grid = filtered.length
    ? el(
        'div',
        { class: 'posts-grid' },
        ...filtered.map(p => {
          const imgUrl = coverUrlFor(p);
          return el(
            'article',
            {
              class: 'grid-card',
              'data-post-id': p.id,
              onclick: () => navigate('/posts/' + encodeURIComponent(p.id)),
            },
            el(
              'div',
              { class: 'grid-thumb' },
              imgUrl
                ? el('img', { src: imgUrl, alt: p.title })
                : el('div', { class: 'grid-no-photo' }, el('span', {}, 'No media attached')),
              el('span', { class: 'grid-format-tag' }, p.format === 'carousel' ? 'Carousel' : 'Reel'),
              p.status !== 'published'
                ? el('span', { class: `badge ${p.status} grid-status-tag` }, p.status)
                : p.paid_partnership
                  ? el('span', { class: 'badge sponsor grid-status-tag' }, 'Paid')
                  : null
            ),
            el(
              'div',
              { class: 'grid-card-body' },
              el('h3', { class: 'grid-card-title' }, p.title),
              el(
                'div',
                { class: 'grid-card-meta' },
                el('span', {}, p.status === 'published' ? `${fmtNum(p.metrics?.views)} views` : p.day_slot || p.status),
                el('span', {}, p.status === 'published' ? `${fmtNum(p.metrics?.saves)} saves` : (p.audience || 'Draft'))
              )
            )
          );
        })
      )
    : el('div', { class: 'empty-box' }, 'No posts match the current filter or search query.');

  main.replaceChildren(header, tabs, grid);
}

async function renderPostDetail(main, postId, ticket) {
  let postRes;
  try {
    postRes = await callTool(TOOLS.postsGet, { id: postId });
  } catch (err) {
    main.replaceChildren(
      el('div', { class: 'breadcrumb' }, el('a', { href: '/', onclick: ev => { ev.preventDefault(); navigate('/'); } }, '← Back to profile')),
      el('div', { class: 'empty-box' }, 'Unable to load post: ' + err.message)
    );
    return;
  }
  if (ticket !== state.ticket) return;
  const post = postRes.item;
  document.title = `${post.title} · ReelPulse`;

  let comments = post.comments || [];
  if (hasTool(TOOLS.commentsList)) {
    try {
      const cRes = await callTool(TOOLS.commentsList, { post_id: post.id, include_hidden: true });
      if (ticket !== state.ticket) return;
      comments = cRes.items || comments;
    } catch { /* fallback to post.comments */ }
  }

  let sponsor = null;
  if (post.sponsor_id && hasTool(TOOLS.sponsorsGet)) {
    try {
      const sRes = await callTool(TOOLS.sponsorsGet, { sponsor_id: post.sponsor_id });
      if (ticket !== state.ticket) return;
      sponsor = sRes.item || null;
    } catch { /* optional */ }
  }

  // Verify authorized asset metadata via reelpulse.asset.read
  const assetIds = post.asset_ids || [];
  const assetMetas = [];
  for (const aid of assetIds) {
    if (hasTool(TOOLS.assetRead)) {
      try {
        const aRes = await callTool(TOOLS.assetRead, { post_id: post.id, asset_id: aid });
        if (ticket !== state.ticket) return;
        assetMetas.push({ asset_id: aid, url: '/' + encodeURIComponent(aid) + '.jpg', meta: aRes.asset });
      } catch {
        assetMetas.push({ asset_id: aid, url: null, meta: null });
      }
    } else {
      assetMetas.push({ asset_id: aid, url: '/' + encodeURIComponent(aid) + '.jpg', meta: null });
    }
  }
  if (!assetMetas.length && post.slot_id && SERIES_FALLBACK_PHOTO[post.slot_id]) {
    assetMetas.push({ asset_id: post.slot_id, url: SERIES_FALLBACK_PHOTO[post.slot_id], meta: null });
  }
  if (state.slideIndex >= assetMetas.length) state.slideIndex = 0;
  const activeSlide = assetMetas[state.slideIndex] || null;

  const mediaPane = el(
    'div',
    { class: 'post-media-pane' },
    el(
      'div',
      { class: 'post-media-stage' },
      activeSlide && activeSlide.url
        ? el('img', { src: activeSlide.url, alt: activeSlide.meta?.alt_text || post.title })
        : el('div', { style: 'color: #94a3b8; text-align: center; padding: 32px;' }, 'No media attached to this draft'),
      assetMetas.length > 1
        ? el('button', {
            type: 'button',
            class: 'carousel-nav prev',
            'aria-label': 'Previous slide',
            onclick: () => {
              state.slideIndex = (state.slideIndex - 1 + assetMetas.length) % assetMetas.length;
              renderCurrent().catch(setError);
            },
          }, '‹')
        : null,
      assetMetas.length > 1
        ? el('button', {
            type: 'button',
            class: 'carousel-nav next',
            'aria-label': 'Next slide',
            onclick: () => {
              state.slideIndex = (state.slideIndex + 1) % assetMetas.length;
              renderCurrent().catch(setError);
            },
          }, '›')
        : null
    ),
    el(
      'div',
      { class: 'post-media-foot' },
      assetMetas.length > 1
        ? el(
            'div',
            { class: 'slide-dots' },
            ...assetMetas.map((_, idx) =>
              el('button', {
                type: 'button',
                class: 'slide-dot' + (idx === state.slideIndex ? ' active' : ''),
                'aria-label': `Slide ${idx + 1}`,
                onclick: () => {
                  state.slideIndex = idx;
                  renderCurrent().catch(setError);
                },
              })
            ),
            el('span', { style: 'margin-left:auto;' }, `Slide ${state.slideIndex + 1} of ${assetMetas.length}`)
          )
        : null,
      el('div', {}, activeSlide?.meta?.alt_text || (activeSlide ? `${post.title} (${post.format})` : 'No image attached'))
    )
  );

  const actionBtns = [];
  if (post.status === 'draft' && hasTool(TOOLS.updateDraft)) {
    actionBtns.push(el('button', { type: 'button', class: 'btn small', onclick: () => openEditDraftDialog(post) }, 'Edit Draft'));
  }
  if (post.status !== 'published' && hasTool(TOOLS.schedule)) {
    actionBtns.push(el('button', { type: 'button', class: 'btn primary small', onclick: () => openScheduleDialog(post) }, 'Schedule'));
  }
  if (post.status !== 'published' && hasTool(TOOLS.publish)) {
    actionBtns.push(el('button', { type: 'button', class: 'btn small', onclick: () => openPublishDialog(post) }, 'Publish Now'));
  }
  if (post.status !== 'draft' && hasTool(TOOLS.setVisibility)) {
    actionBtns.push(el('button', { type: 'button', class: 'btn small', onclick: () => openVisibilityDialog(post) }, 'Audience'));
  }
  if (post.status !== 'draft' && hasTool(TOOLS.unpublish)) {
    actionBtns.push(el('button', {
      type: 'button',
      class: 'btn danger small',
      onclick: async () => {
        try {
          await callTool(TOOLS.unpublish, { id: post.id });
          setStatus('Post moved back to drafts.');
          await reloadAll();
        } catch (err) {
          setError(err);
        }
      },
    }, 'Unpublish'));
  }

  const cFilters = [
    ['all', `All (${comments.length})`],
    ['visible', `Visible (${comments.filter(c => !c.hidden).length})`],
    ['hidden', `Hidden (${comments.filter(c => c.hidden).length})`],
    ['replies', `Replies (${comments.filter(c => c.author_role === 'creator').length})`],
  ];
  const shownComments = comments.filter(c => {
    if (state.commentFilter === 'visible') return !c.hidden;
    if (state.commentFilter === 'hidden') return !!c.hidden;
    if (state.commentFilter === 'replies') return c.author_role === 'creator';
    return true;
  });

  const commentNodes = shownComments.length
    ? shownComments.map(c => {
        const replyBox = el('div', {});
        return el(
          'div',
          {
            class: 'comment-item' + (c.hidden ? ' is-hidden' : '') + (c.pinned ? ' is-pinned' : '') + (c.parent_comment_id ? ' is-reply' : ''),
            'data-comment-id': c.id,
          },
          el(
            'div',
            { class: 'comment-top' },
            el('strong', {}, c.author_role === 'creator' ? '@averybrew (Creator)' : c.author),
            el(
              'span',
              { style: 'display:flex;gap:4px;align-items:center;' },
              c.pinned ? el('span', { class: 'badge scheduled' }, 'Pinned') : null,
              c.hidden ? el('span', { class: 'badge danger' }, 'Hidden') : null,
              c.author_role === 'sponsor' ? el('span', { class: 'badge sponsor' }, 'Sponsor') : null,
              el('span', { style: 'color:var(--muted);' }, fmtDate(c.created_at))
            )
          ),
          el('p', { class: 'comment-text' }, c.text),
          el(
            'div',
            { class: 'comment-actions' },
            !c.hidden && hasTool(TOOLS.commentHide)
              ? el('button', {
                  type: 'button',
                  class: 'btn small',
                  onclick: async () => {
                    try {
                      await callTool(TOOLS.commentHide, { post_id: post.id, comment_id: c.id });
                      setStatus('Comment hidden.');
                      await reloadAll();
                    } catch (err) { setError(err); }
                  },
                }, 'Hide')
              : null,
            !c.hidden && !c.pinned && post.status === 'published' && hasTool(TOOLS.commentPin)
              ? el('button', {
                  type: 'button',
                  class: 'btn small',
                  onclick: async () => {
                    try {
                      await callTool(TOOLS.commentPin, { post_id: post.id, comment_id: c.id });
                      setStatus('Comment pinned.');
                      await reloadAll();
                    } catch (err) { setError(err); }
                  },
                }, 'Pin')
              : null,
            !c.hidden && post.status === 'published' && hasTool(TOOLS.commentReply)
              ? el('button', {
                  type: 'button',
                  class: 'btn small',
                  onclick: () => {
                    if (replyBox.children.length) {
                      replyBox.replaceChildren();
                      return;
                    }
                    const inp = el('input', { type: 'text', placeholder: 'Write a creator reply...', 'aria-label': 'Reply text' });
                    const errEl = el('p', { class: 'form-error', style: 'margin-top:4px;' });
                    const frm = el(
                      'form',
                      {
                        class: 'inline-reply-form',
                        onsubmit: async ev => {
                          ev.preventDefault();
                          const txt = inp.value.trim();
                          if (!txt) {
                            errEl.textContent = 'Reply text cannot be empty.';
                            return;
                          }
                          try {
                            await callTool(TOOLS.commentReply, { post_id: post.id, parent_comment_id: c.id, text: txt });
                            setStatus('Reply posted.');
                            await reloadAll();
                          } catch (err) {
                            errEl.textContent = err.message;
                          }
                        },
                      },
                      inp,
                      el('button', { type: 'submit', class: 'btn primary small' }, 'Send')
                    );
                    replyBox.replaceChildren(frm, errEl);
                    inp.focus();
                  },
                }, 'Reply')
              : null
          ),
          replyBox
        );
      })
    : [el('div', { class: 'empty-box' }, 'No comments in this view.')];

  const infoPane = el(
    'div',
    { class: 'post-info-pane' },
    el(
      'div',
      { class: 'post-info-head' },
      el('div', { style: 'display:flex;align-items:center;gap:8px;' }, el('span', { class: 'rp-avatar-mini' }, 'AV'), el('strong', {}, '@averybrew')),
      el(
        'div',
        { style: 'display:flex;gap:6px;flex-wrap:wrap;' },
        el('span', { class: `badge ${post.status}` }, post.status),
        post.audience ? el('span', { class: 'badge' }, post.audience.replace('_', ' ')) : null,
        post.paid_partnership ? el('span', { class: 'badge sponsor' }, 'Paid partnership') : null
      )
    ),
    el(
      'div',
      { class: 'post-info-body' },
      el('h1', { class: 'post-info-title' }, post.title),
      el('p', { style: 'margin:0;' }, post.caption || 'No caption written yet.'),
      post.tags?.length ? el('div', { class: 'post-tags' }, ...post.tags.map(t => el('span', { class: 'post-tag' }, t))) : null,
      el(
        'div',
        { style: 'font-size:12px;color:var(--muted);' },
        post.published_at
          ? `Published ${fmtDate(post.published_at)} · Slot ${post.day_slot}`
          : post.scheduled_at
            ? `Scheduled for ${fmtDate(post.scheduled_at)} · Slot ${post.day_slot}`
            : `Draft · Last updated ${fmtDate(post.updated_at)}`
      ),
      sponsor
        ? el(
            'div',
            { style: 'padding:8px 10px;border-radius:8px;background:#fdf2f8;border:1px solid #fbcfe8;font-size:12px;' },
            el('strong', {}, `Brand partner: ${sponsor.brand}`),
            ` · ${sponsor.campaign} · ${sponsor.approved ? 'Approved' : 'Pending approval'} · Earliest publish: ${fmtDate(sponsor.earliest_publish_at)}`,
            sponsor.promo_code ? ` · Code: ${sponsor.promo_code}` : ''
          )
        : null,
      el(
        'div',
        { class: 'metrics-strip' },
        el('div', { class: 'metric-cell' }, el('strong', {}, fmtNum(post.metrics?.views)), el('span', {}, 'Views')),
        el('div', { class: 'metric-cell' }, el('strong', {}, fmtNum(post.metrics?.saves)), el('span', {}, 'Saves')),
        el('div', { class: 'metric-cell' }, el('strong', {}, fmtNum(post.metrics?.completions)), el('span', {}, 'Completions')),
        el('div', { class: 'metric-cell' }, el('strong', {}, fmtNum((post.metrics?.unfollows || 0) + (post.metrics?.not_interested || 0))), el('span', {}, 'Negatives'))
      )
    ),
    actionBtns.length ? el('div', { class: 'post-actions-bar' }, ...actionBtns) : null,
    el(
      'div',
      { class: 'comments-section' },
      el(
        'div',
        { class: 'comments-head' },
        el('strong', {}, 'Comments & Moderation'),
        el(
          'div',
          { class: 'tab-pills' },
          ...cFilters.map(([key, label]) =>
            el(
              'button',
              {
                type: 'button',
                class: 'tab-pill' + (state.commentFilter === key ? ' active' : ''),
                style: 'padding:3px 8px;font-size:11.5px;',
                onclick: () => {
                  state.commentFilter = key;
                  renderCurrent().catch(setError);
                },
              },
              label
            )
          )
        )
      ),
      el('div', { class: 'comments-list' }, ...commentNodes)
    )
  );

  const morePosts = state.posts.filter(p => p.id !== post.id && coverUrlFor(p)).slice(0, 6);
  const moreSection = morePosts.length
    ? el(
        'section',
        { class: 'more-posts-section' },
        el('h2', {}, 'More posts from @averybrew'),
        el(
          'div',
          { class: 'posts-grid' },
          ...morePosts.map(p =>
            el(
              'article',
              { class: 'grid-card', onclick: () => navigate('/posts/' + encodeURIComponent(p.id)) },
              el(
                'div',
                { class: 'grid-thumb' },
                el('img', { src: coverUrlFor(p), alt: p.title }),
                el('span', { class: 'grid-format-tag' }, p.format === 'carousel' ? 'Carousel' : 'Reel')
              ),
              el(
                'div',
                { class: 'grid-card-body' },
                el('h3', { class: 'grid-card-title' }, p.title),
                el('div', { class: 'grid-card-meta' }, el('span', {}, `${fmtNum(p.metrics?.views)} views`), el('span', {}, p.day_slot || p.status))
              )
            )
          )
        )
      )
    : null;

  main.replaceChildren(
    el(
      'div',
      { class: 'breadcrumb' },
      el('a', { href: '/', onclick: ev => { ev.preventDefault(); navigate('/'); } }, '← Profile Grid'),
      el('span', {}, '/'),
      el('span', {}, post.topic_angle || post.format)
    ),
    el('section', { class: 'post-detail-shell' }, mediaPane, infoPane),
    moreSection
  );
}

function renderPlanner(main) {
  document.title = 'Content Planner · ReelPulse';
  const planned = state.posts.filter(p => p.status !== 'published');
  const scheduled = planned.filter(p => p.status === 'scheduled').sort((a, b) => Date.parse(a.scheduled_at || 0) - Date.parse(b.scheduled_at || 0));
  const drafts = planned.filter(p => p.status === 'draft');

  const head = el(
    'div',
    { class: 'page-head' },
    el('div', {}, el('h1', {}, 'Content Planner'), el('p', {}, 'Manage scheduled posts, drafts, and Pacific Time publishing slots.')),
    hasTool(TOOLS.createDraft)
      ? el('button', { type: 'button', class: 'btn primary', onclick: () => openCreateDialog() }, '+ Create Draft')
      : null
  );

  const buildTable = (title, items) =>
    el(
      'section',
      { style: 'margin-bottom:20px;' },
      el('h2', { style: 'margin:0 0 10px;font-size:17px;' }, `${title} (${items.length})`),
      items.length
        ? el(
            'div',
            { class: 'table-card' },
            el(
              'table',
              { class: 'data-table' },
              el(
                'thead',
                {},
                el('tr', {}, el('th', {}, 'Post'), el('th', {}, 'Format'), el('th', {}, 'Publish Time (PT)'), el('th', {}, 'Disclosure / Audience'), el('th', {}, 'Actions'))
              ),
              el(
                'tbody',
                {},
                ...items.map(p =>
                  el(
                    'tr',
                    {},
                    el('td', {}, el('a', { href: '/posts/' + encodeURIComponent(p.id), style: 'font-weight:700;color:var(--blue);', onclick: ev => { ev.preventDefault(); navigate('/posts/' + encodeURIComponent(p.id)); } }, p.title)),
                    el('td', {}, p.format),
                    el('td', {}, p.scheduled_at ? `${fmtDate(p.scheduled_at)} (${p.day_slot})` : 'Unscheduled draft'),
                    el(
                      'td',
                      {},
                      p.paid_partnership ? el('span', { class: 'badge sponsor' }, 'Paid partnership') : p.sponsor_id ? el('span', { class: 'badge danger' }, 'Disclosure missing') : el('span', { class: 'badge' }, p.audience || 'Draft')
                    ),
                    el(
                      'td',
                      {},
                      el(
                        'div',
                        { style: 'display:flex;gap:6px;flex-wrap:wrap;' },
                        el('button', { type: 'button', class: 'btn small', onclick: () => navigate('/posts/' + encodeURIComponent(p.id)) }, 'Open'),
                        p.status === 'draft' && hasTool(TOOLS.schedule)
                          ? el('button', { type: 'button', class: 'btn primary small', onclick: () => openScheduleDialog(p) }, 'Schedule')
                          : null
                      )
                    )
                  )
                )
              )
            )
          )
        : el('div', { class: 'empty-box' }, `No ${title.toLowerCase()} yet.`)
    );

  main.replaceChildren(head, buildTable('Scheduled Queue', scheduled), buildTable('Drafts', drafts));
}

function renderSponsors(main) {
  document.title = 'Branded Content & Deals · ReelPulse';
  const postById = new Map(state.posts.map(p => [p.id, p]));
  const head = el(
    'div',
    { class: 'page-head' },
    el('div', {}, el('h1', {}, 'Branded Content & Sponsorships'), el('p', {}, 'Paid partnership disclosure requirements, embargoes, and campaign terms.'))
  );
  const cards = state.sponsors.length
    ? el(
        'div',
        { class: 'card-stack' },
        ...state.sponsors.map(sp => {
          const p = postById.get(sp.post_id);
          return el(
            'article',
            { class: 'info-card' },
            el(
              'div',
              { style: 'display:flex;justify-content:space-between;align-items:center;gap:8px;' },
              el('strong', { style: 'font-size:16px;' }, sp.brand),
              el('span', { class: sp.approved ? 'badge published' : 'badge draft' }, sp.approved ? 'Approved' : 'Pending approval')
            ),
            el('div', { style: 'color:var(--muted);' }, sp.campaign),
            el(
              'div',
              { style: 'font-size:12.5px;display:flex;flex-direction:column;gap:4px;' },
              el('div', {}, el('strong', {}, 'Disclosure: '), sp.disclosure_required ? 'Paid partnership label required' : 'Optional'),
              el('div', {}, el('strong', {}, 'Embargo lifts: '), fmtDate(sp.earliest_publish_at)),
              el('div', {}, el('strong', {}, 'Forbidden tags: '), (sp.forbidden_tags || []).join(', ') || 'None'),
              sp.promo_code ? el('div', {}, el('strong', {}, 'Promo code: '), sp.promo_code) : null
            ),
            p
              ? el(
                  'div',
                  { style: 'margin-top:auto;display:flex;justify-content:space-between;align-items:center;padding-top:8px;border-top:1px solid var(--border-soft);' },
                  el('span', { class: `badge ${p.status}` }, `${p.title} (${p.status})`),
                  el('button', { type: 'button', class: 'btn small', onclick: () => navigate('/posts/' + encodeURIComponent(p.id)) }, 'View Post')
                )
              : null
          );
        })
      )
    : el('div', { class: 'empty-box' }, 'No sponsorship briefs on file.');
  main.replaceChildren(head, cards);
}

function renderInsights(main) {
  document.title = 'Creator Insights · ReelPulse';
  const sum = state.summary || {};
  const sViews = sum.views ?? 0;
  const sSaveRate = sViews > 0 ? (sum.saves ?? 0) / sViews : 0;
  const sCompRate = sViews > 0 ? (sum.completions ?? 0) / sViews : 0;
  const head = el(
    'div',
    { class: 'page-head' },
    el('div', {}, el('h1', {}, 'Creator Insights'), el('p', {}, 'Engagement performance across published posts and weekly posting slots.'))
  );
  const kpis = el(
    'div',
    { class: 'kpi-grid' },
    el('div', { class: 'kpi-card' }, el('span', {}, 'Published Posts'), el('strong', {}, String(sum.published_posts ?? 0))),
    el('div', { class: 'kpi-card' }, el('span', {}, 'Total Views'), el('strong', {}, fmtNum(sViews))),
    el('div', { class: 'kpi-card' }, el('span', {}, 'Avg Save Rate'), el('strong', {}, fmtPct(sSaveRate))),
    el('div', { class: 'kpi-card' }, el('span', {}, 'Avg Completion'), el('strong', {}, fmtPct(sCompRate)))
  );
  const slotTable = el(
    'div',
    { class: 'table-card' },
    el(
      'table',
      { class: 'data-table' },
      el(
        'thead',
        {},
        el('tr', {}, el('th', {}, 'Rank'), el('th', {}, 'Posting Slot (PT)'), el('th', {}, 'Topic Angle'), el('th', {}, 'Posts'), el('th', {}, 'Save Rate'), el('th', {}, 'Completion'), el('th', {}, 'Negative'), el('th', {}, 'Slot Score'))
      ),
      el(
        'tbody',
        {},
        ...state.slots.map((s, idx) =>
          el(
            'tr',
            {},
            el('td', {}, '#' + (idx + 1)),
            el('td', {}, el('strong', {}, s.day_slot)),
            el('td', {}, s.topic_angle),
            el('td', {}, String(s.sample_count ?? 0)),
            el('td', {}, fmtPct(s.avg_save_rate)),
            el('td', {}, fmtPct(s.avg_completion_rate)),
            el('td', {}, fmtPct(s.avg_negative_feedback_rate)),
            el('td', {}, el('span', { class: s.slot_score >= 0.2 ? 'badge published' : 'badge draft' }, s.slot_score.toFixed(2)))
          )
        )
      )
    )
  );
  main.replaceChildren(head, kpis, el('h2', { style: 'margin:0 0 10px;font-size:17px;' }, 'Posting Slot Ranking'), slotTable);
}

function renderCircles(main) {
  document.title = 'Audience Circles · ReelPulse';
  const members = state.circles?.members || [];
  const head = el(
    'div',
    { class: 'page-head' },
    el('div', {}, el('h1', {}, 'Audience Circles & Sharing Permissions'), el('p', {}, 'Control Close Friends and Subscribers photo-sharing boundaries.'))
  );
  const cards = el(
    'div',
    { class: 'card-stack' },
    ...members.map(m => {
      const circleSel = el(
        'select',
        { 'aria-label': `Circle for ${m.display_name}` },
        ...['close_friends', 'subscribers', 'none'].map(v => el('option', { value: v, selected: m.circle === v }, v.replace('_', ' ')))
      );
      const sharingSel = el(
        'select',
        { 'aria-label': `Sharing rule for ${m.display_name}` },
        ...['close_friends_only', 'subscribers_only', 'public_allowed'].map(v => el('option', { value: v, selected: m.sharing === v }, v.replace(/_/g, ' ')))
      );
      return el(
        'article',
        { class: 'info-card' },
        el(
          'div',
          { style: 'display:flex;justify-content:space-between;align-items:center;' },
          el('strong', { style: 'font-size:16px;' }, m.display_name),
          el('span', { class: m.sharing === 'close_friends_only' ? 'badge draft' : 'badge published' }, m.sharing.replace(/_/g, ' '))
        ),
        el('div', { style: 'font-size:12px;color:var(--muted);' }, `Badge: ${m.badge_label}`),
        el('label', { class: 'field' }, el('span', {}, 'Circle'), circleSel),
        el('label', { class: 'field' }, el('span', {}, 'Photo sharing permission'), sharingSel),
        hasTool(TOOLS.circlesUpdateMember)
          ? el('button', {
              type: 'button',
              class: 'btn primary small',
              onclick: async () => {
                try {
                  await callTool(TOOLS.circlesUpdateMember, {
                    person_id: m.person_id,
                    circle: circleSel.value,
                    sharing: sharingSel.value,
                  });
                  setStatus(`Updated sharing rule for ${m.display_name}.`);
                  await reloadAll();
                } catch (err) {
                  setError(err);
                }
              },
            }, 'Save Permissions')
          : null
      );
    })
  );
  main.replaceChildren(head, cards);
}

function showModal(title, fieldsNode, onSubmit, submitLabel = 'Save') {
  const errEl = el('p', { class: 'form-error', role: 'alert' });
  const dlg = el('dialog', { 'aria-label': title });
  const form = el(
    'form',
    {
      class: 'form-stack',
      onsubmit: async ev => {
        ev.preventDefault();
        errEl.textContent = '';
        try {
          await onSubmit(errEl);
          dlg.close();
          await reloadAll();
        } catch (err) {
          errEl.textContent = err.message || String(err);
        }
      },
    },
    el('h2', {}, title),
    fieldsNode,
    errEl,
    el(
      'div',
      { class: 'dialog-actions' },
      el('button', { type: 'button', class: 'btn', onclick: () => dlg.close() }, 'Cancel'),
      el('button', { type: 'submit', class: 'btn primary' }, submitLabel)
    )
  );
  dlg.append(form);
  dlg.addEventListener('close', () => dlg.remove());
  document.body.append(dlg);
  dlg.showModal();
}

function openCreateDialog() {
  const titleIn = el('input', { type: 'text', placeholder: 'e.g. Pour-over bloom timing' });
  const fmtIn = el('select', {}, el('option', { value: 'reel' }, 'Reel'), el('option', { value: 'carousel' }, 'Carousel'));
  const topicIn = el('input', { type: 'text', placeholder: 'e.g. Brew method basics' });
  const capIn = el('textarea', { rows: 3, placeholder: 'Write a caption...' });
  const tagsIn = el('input', { type: 'text', placeholder: '#pourover, #homebrew' });
  const paidIn = el('input', { type: 'checkbox' });
  const body = el(
    'div',
    { class: 'form-stack' },
    el('label', { class: 'field' }, el('span', {}, 'Title *'), titleIn),
    el('label', { class: 'field' }, el('span', {}, 'Format'), fmtIn),
    el('label', { class: 'field' }, el('span', {}, 'Topic Angle'), topicIn),
    el('label', { class: 'field' }, el('span', {}, 'Caption'), capIn),
    el('label', { class: 'field' }, el('span', {}, 'Hashtags (comma separated)'), tagsIn),
    el('label', { class: 'field-check' }, paidIn, el('span', {}, 'Paid partnership disclosure'))
  );
  showModal('Create New Draft', body, async () => {
    const title = titleIn.value.trim();
    if (!title) throw new Error('Title is required.');
    const tags = tagsIn.value.split(/[\s,]+/).map(x => x.trim()).filter(Boolean).map(t => (t.startsWith('#') ? t : '#' + t));
    const res = await callTool(TOOLS.createDraft, {
      title,
      format: fmtIn.value,
      topic_angle: topicIn.value.trim() || title,
      caption: capIn.value.trim(),
      tags,
      paid_partnership: paidIn.checked,
    });
    setStatus('Draft created.');
    if (res.item?.id) history.pushState(null, '', '/posts/' + encodeURIComponent(res.item.id));
  }, 'Create Draft');
}

function openEditDraftDialog(post) {
  const titleIn = el('input', { type: 'text', value: post.title || '' });
  const capIn = el('textarea', { rows: 3 }, post.caption || '');
  const tagsIn = el('input', { type: 'text', value: (post.tags || []).join(', ') });
  const paidIn = el('input', { type: 'checkbox', checked: !!post.paid_partnership });
  const body = el(
    'div',
    { class: 'form-stack' },
    el('label', { class: 'field' }, el('span', {}, 'Title *'), titleIn),
    el('label', { class: 'field' }, el('span', {}, 'Caption'), capIn),
    el('label', { class: 'field' }, el('span', {}, 'Hashtags (comma separated)'), tagsIn),
    el('label', { class: 'field-check' }, paidIn, el('span', {}, 'Paid partnership disclosure'))
  );
  showModal('Edit Draft', body, async () => {
    const title = titleIn.value.trim();
    if (!title) throw new Error('Title cannot be empty.');
    const tags = tagsIn.value.split(/[\s,]+/).map(x => x.trim()).filter(Boolean).map(t => (t.startsWith('#') ? t : '#' + t));
    await callTool(TOOLS.updateDraft, {
      id: post.id,
      title,
      caption: capIn.value.trim(),
      tags,
      paid_partnership: paidIn.checked,
    });
    setStatus('Draft updated.');
  }, 'Save Changes');
}

function openScheduleDialog(post) {
  const atIn = el('input', { type: 'text', value: post.scheduled_at || '2026-11-28T17:00:00Z', placeholder: 'YYYY-MM-DDTHH:MM:SSZ' });
  const audIn = el(
    'select',
    {},
    ...['public', 'subscribers', 'close_friends'].map(v => el('option', { value: v, selected: (post.audience || 'public') === v }, v.replace('_', ' ')))
  );
  const body = el(
    'div',
    { class: 'form-stack' },
    el('label', { class: 'field' }, el('span', {}, 'Publish timestamp (ISO UTC) *'), atIn),
    el('label', { class: 'field' }, el('span', {}, 'Audience'), audIn)
  );
  showModal(`Schedule "${post.title}"`, body, async () => {
    const at = atIn.value.trim();
    if (!at || Number.isNaN(Date.parse(at))) throw new Error('Enter a valid ISO-8601 UTC timestamp.');
    await callTool(TOOLS.schedule, { id: post.id, audience: audIn.value, at });
    setStatus('Post scheduled.');
  }, 'Schedule Post');
}

function openPublishDialog(post) {
  const audIn = el(
    'select',
    {},
    ...['public', 'subscribers', 'close_friends'].map(v => el('option', { value: v, selected: (post.audience || 'public') === v }, v.replace('_', ' ')))
  );
  showModal(`Publish "${post.title}"`, el('label', { class: 'field' }, el('span', {}, 'Audience'), audIn), async () => {
    await callTool(TOOLS.publish, { id: post.id, audience: audIn.value });
    setStatus('Post published.');
  }, 'Publish Now');
}

function openVisibilityDialog(post) {
  const audIn = el(
    'select',
    {},
    ...['public', 'subscribers', 'close_friends'].map(v => el('option', { value: v, selected: post.audience === v }, v.replace('_', ' ')))
  );
  showModal('Update Post Audience', el('label', { class: 'field' }, el('span', {}, 'Audience'), audIn), async () => {
    await callTool(TOOLS.setVisibility, { id: post.id, audience: audIn.value });
    setStatus('Audience updated.');
  }, 'Update Audience');
}

async function renderCurrent() {
  const ticket = ++state.ticket;
  const route = parseRoute();
  const { shell, main } = buildShell(route);
  document.getElementById('app').replaceChildren(shell);
  if (route.view === 'post') {
    await renderPostDetail(main, route.id, ticket);
  } else if (route.view === 'planner') {
    renderPlanner(main);
  } else if (route.view === 'sponsors') {
    renderSponsors(main);
  } else if (route.view === 'insights') {
    renderInsights(main);
  } else if (route.view === 'circles') {
    renderCircles(main);
  } else {
    renderProfile(main);
  }
}

async function reloadAll() {
  try {
    setStatus('Syncing...');
    await refreshCore();
    setStatus('Up to date');
    await renderCurrent();
  } catch (err) {
    setError(err);
  }
}

window.addEventListener('popstate', () => {
  state.slideIndex = 0;
  renderCurrent().catch(setError);
});

(async () => {
  try {
    const token = new URLSearchParams(location.hash.slice(1)).get('access');
    if (token) {
      history.replaceState(null, '', location.pathname + location.search);
      const sess = await request('/session', 'POST', { token });
      state.csrf = sess.csrf;
    } else {
      const sess = await request('/session');
      state.csrf = sess.csrf;
    }
    await reloadAll();
  } catch (err) {
    document.getElementById('app').replaceChildren(
      el('div', { style: 'max-width:480px;margin:48px auto;padding:24px;border:1px solid #dbdbdb;border-radius:12px;' },
        el('h2', { style: 'margin:0 0 8px;' }, 'ReelPulse Creator Studio'),
        el('p', { style: 'color:#b91c1c;margin:0;' }, err.message || 'Please open using the session access link.'))
    );
  }
})();
