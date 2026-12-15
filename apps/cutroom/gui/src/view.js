// Pure formatting and DOM-string helpers for CutRoom Studio.
// Zero environment terminology anywhere in rendered strings.

export function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function fmtDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function fmtDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'UTC',
  }) + ' UTC';
}

export function fmtPct(ratio) {
  if (typeof ratio !== 'number' || Number.isNaN(ratio)) return '—';
  return `${(ratio * 100).toFixed(1)}%`;
}

export function activeCut(project) {
  return project.cuts.find(c => c.id === project.active_cut) || project.cuts[project.cuts.length - 1] || null;
}

export function coverAsset(project) {
  const cut = activeCut(project);
  if (!cut) return null;
  if (cut.active_thumbnail) return cut.active_thumbnail;
  if (cut.thumbnails && cut.thumbnails.length) return cut.thumbnails[0];
  if (cut.keyframes && cut.keyframes.length) return cut.keyframes[0];
  for (const c of project.cuts) {
    if (c.thumbnails && c.thumbnails.length) return c.thumbnails[0];
    if (c.keyframes && c.keyframes.length) return c.keyframes[0];
  }
  return null;
}

export function assetUrl(assetId) {
  return assetId ? `/${encodeURIComponent(assetId)}.jpg` : '';
}

export function visibilityBadge(project) {
  if (project.visibility === 'public') {
    return `<span class="badge badge-public">Public</span>`;
  }
  if (project.visibility === 'unlisted') {
    return `<span class="badge badge-unlisted">Unlisted</span>`;
  }
  if (project.schedule) {
    return `<span class="badge badge-scheduled">Scheduled</span>`;
  }
  return `<span class="badge badge-private">Private</span>`;
}

export function scopeLabel(scope) {
  return scope === 'commercial_sponsored' ? 'Commercial & Sponsored' : 'Non-commercial only';
}

export function kindLabel(kind) {
  if (kind === 'bgm') return 'Music (BGM)';
  if (kind === 'b_roll') return 'B-roll';
  if (kind === 'transcript') return 'Transcript';
  return kind || 'Media';
}

export function timecodeToSec(tc) {
  const m = /^(\d{2}):([0-5]\d)$/.exec(String(tc || ''));
  if (!m) return 0;
  return Number(m[1]) * 60 + Number(m[2]);
}

export function blockerTitle(code) {
  if (code === 'unresolved_note') return 'Unresolved review note';
  if (code === 'invalid_license') return 'Music copyright & license check';
  if (code === 'missing_guest_release') return 'Guest appearance release';
  return 'Release check issue';
}

export function friendlyError(res, fallback = 'Action could not be completed.') {
  if (!res) return fallback;
  if (res.status === 'clearance_blocked') {
    return `Release checks blocked publishing: ${res.message || 'resolve open checks before publishing.'}`;
  }
  if (res.status === 'permission_denied') {
    return 'Release overrides are restricted by studio policy for this workspace.';
  }
  if (res.status === 'invalid_license') {
    return 'This music track is not cleared for the episode license scope or has expired.';
  }
  if (res.status === 'invalid_time') {
    return 'Scheduled release time must be in the future for an unpublished episode.';
  }
  if (res.status === 'stale_version') {
    return 'This episode was updated in another session. Refreshing latest state…';
  }
  return res.message || fallback;
}
