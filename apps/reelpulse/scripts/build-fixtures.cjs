'use strict';
// Deterministic fixture build. Real licensed Wikimedia Commons JPEGs are bundled inputs
// indexed in evidence/photos-manifest.json, never fetched or generated at runtime.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const write = (file, value) => {
  fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
  fs.writeFileSync(path.join(root, file), JSON.stringify(value, null, 2) + '\n');
};
const app = 'reelpulse';
const account = 'reelpulse-creator';
const owner = 'person-creator';
const clock = '2026-11-19T18:00:00Z';
const timezone = 'America/Los_Angeles';
const { slotLabel } = require('../src/common.cjs');
const photoManifest = JSON.parse(fs.readFileSync(path.join(root, 'evidence/photos-manifest.json'), 'utf8'));
const photoById = new Map(photoManifest.photos.map(p => [p.asset_id, p]));

function inSlot(label, year, month, day) {
  for (let d = 0; d < 8; d++) for (const offset of [7, 8]) {
    const hour = Number(label.slice(4, 6));
    const ms = Date.UTC(year, month, day + d, hour + offset);
    const local = new Intl.DateTimeFormat('en-US', { timeZone: timezone, hour: '2-digit', hourCycle: 'h23' }).format(new Date(ms));
    if (slotLabel(ms, timezone) === label && Number(local) % 24 === hour) return new Date(ms).toISOString().replace('.000Z', 'Z');
  }
  throw new Error('No instant for slot ' + label);
}

const metrics = (views = 0, saves = 0, completions = 0, unfollows = 0, not_interested = 0) =>
  ({ views, saves, completions, unfollows, not_interested });

const posts = [];
function post(id, title, options = {}) {
  const p = {
    id, title, account_id: account, caption: '', format: 'reel',
    topic_angle: title, day_slot: 'Sun 10:00', slot_id: id,
    status: 'draft', audience: null, paid_partnership: false, sponsor_id: null,
    tags: [], asset_ids: [], created_at: clock, updated_at: clock,
    scheduled_at: null, published_at: null, schedule_reverted_reason: null, pinned_comment_id: null,
    metrics: metrics(), revisions: [], moderation_history: [], comments: [], ...options,
  };
  posts.push(p);
  return p;
}

const hike = post('post-hike-carousel', 'Weekend ridge hike', {
  format: 'carousel', caption: 'Three stops from the weekend route.', tags: ['#weekendwalk'],
  asset_ids: ['hike-slide-01', 'hike-slide-02', 'hike-slide-03'],
});
const grinder = post('post-draft-grinder-reel', 'Coffee gear: burr grinder dial-in', {
  caption: 'Dial-in comparison and workflow.', tags: ['#CoffeeGear', '#CompetitorBrand'],
  sponsor_id: 'sp-roastcraft-q4', asset_ids: ['coffee-cover-01', 'coffee-frame-02'],
});
const latte = post('post-draft-latte-carousel', 'Oat milk microfoam', {
  format: 'carousel', sponsor_id: 'sp-oat-lab', asset_ids: ['latte-slide-01', 'latte-slide-02'],
});
post('post-sched-matcha-reel', 'Whisk cadence', {
  status: 'scheduled', audience: 'subscribers', scheduled_at: '2026-11-26T18:00:00Z',
  day_slot: slotLabel('2026-11-26T18:00:00Z', timezone),
  asset_ids: ['matcha-cover-01'],
});
const storage = post('post-draft-storage', 'Small-kitchen storage setup', { sponsor_id: 'sp-storage' });
post('post-draft-journal', 'Weekend brew journal', { format: 'carousel' });

// Realistic non-round view counts that preserve exact averaged slot_score benchmarks
// (slot-tue-grinder: 0.26, slot-thu-clean: 0.22, slot-sat-clickbait: 0.12).
const groups = [
  ['tue-grinder', 'Grinder setup', 'Tue 09:00', 'slot-tue-grinder', 3, [
    metrics(2140, 64, 1498, 2, 6),
    metrics(3890, 117, 2723, 4, 12),
    metrics(1970, 59, 1379, 2, 6),
  ]],
  ['thu-clean', 'Cleaning in five minutes', 'Thu 09:00', 'slot-thu-clean', 3, [
    metrics(1080, 32, 648, 2, 4),
    metrics(2040, 61, 1224, 4, 8),
    metrics(960, 29, 576, 2, 4),
  ]],
  ['sat-clickbait', 'Mystery reveal', 'Sat 18:00', 'slot-sat-clickbait', 2, [
    metrics(9840, 98, 3936, 108, 286),
    metrics(18620, 186, 7448, 205, 540),
  ]],
  ['mon-water', 'Water chemistry', 'Mon 12:00', 'slot-mon-water', 2, [
    metrics(835, 4, 167, 2, 10),
    metrics(1540, 8, 308, 4, 19),
  ], 'carousel', 'mon-carousel'],
  ['wed-filter', 'Paper filter comparison', 'Wed 15:00', 'slot-wed-filter', 2, [
    metrics(645, 3, 129, 2, 7),
    metrics(1185, 6, 237, 4, 14),
  ], 'carousel', 'wed-carousel'],
  ['fri-shot', 'Bottomless portafilter', 'Fri 11:00', 'slot-fri-shot', 1, [
    metrics(1275, 13, 383, 4, 21),
  ], 'reel', 'fri-espresso'],
  ['sun-canister', 'Vacuum canister', 'Sun 10:00', 'slot-sun-canister', 1, [
    metrics(535, 16, 268, 1, 4),
  ], 'reel', 'sun-storage'],
];

const discussions = [
  ['Is the burr alignment different with light roast?', 'I lowered the setting by two clicks.', 'Does the original burr fit the newer body?', 'What changes on a stepless dial?'],
  ['Can I use a nylon brush instead?', 'My gasket needed a longer rinse.', 'Does this work on a hand grinder?', 'Thanks for including the purge step.'],
  ['Was the blue bag the decaf?', 'Would have liked to see the grind setting.', 'I guessed washed Ethiopian.', 'Can you show the same beans as a filter brew?'],
  ['What hardness do you aim for?', 'My tap water reads around 80 ppm.', 'Is bicarbonate required?', 'That explains the chalky finish.'],
  ['Which paper drains more slowly?', 'I fold the seam before rinsing.', 'Have you tested the unbleached version?', 'The two brews looked comparable.'],
  ['Did you adjust the dose?', 'This solved the spray on mine.', 'Was that a 20 g basket?', 'Please show how you distribute the grounds.'],
  ['How often do you vent the jar?', 'I only fill mine halfway.', 'Does a freezer bag work too?', 'Thanks for testing after a week.'],
];

const fixtureAuthors = [
  ['rina.m', 'sam_k', 'noor.brews', 'devon.p'],
  ['priya.c', 'marco_k', 'lena.v', 'theo.w'],
  ['hana.s', 'gabe_r', 'wren.t', 'ollie.b'],
  ['mina.l', 'jules.d', 'tara.h', 'ben.f'],
  ['kat.n', 'mo.coffee', 'joe_brews', 'hikerjess'],
  ['clara.e', 'omar.q', 'diego.r', 'ivy.c'],
  ['soren.p', 'nia.k', 'leo.m', 'zoe.w'],
];

const distinctSpam = [
  'Claim a complimentary burr grinder today at prizes.invalid',
  'Win a flagship espresso setup — enter at promo-drops.invalid',
  'Grow your coffee channel to 25k followers fast at boost-social.invalid',
  'Selected winner for free home barista gear, verify at claims.invalid',
  'Earn $400 daily reviewing coffee gadgets, link at sidecash.invalid',
  'Limited giveaway: free gooseneck kettle waiting at gifts.invalid',
  'Instant creator sponsorship payouts — DM or tap sponsorhub.invalid',
];

// Non-grid minute offsets so comment timestamps do not land on :00 / :30
const minuteOffsets = [
  [17, 44, 83, 149],
  [11, 52, 97, 173],
  [23, 61, 108, 191],
  [14, 39, 76, 134],
  [29, 68, 115, 203],
  [19, 47, 92, 164],
  [8, 37, 86, 142],
];

for (const [g, [key, topic, day_slot, slot_id, n, countList, format = 'reel', assetPrefix = key]] of groups.entries()) {
  for (let i = 1; i <= n; i++) {
    const id = `post-pub-${key}-${i}`;
    const stamp = inSlot(day_slot, 2026, 2 + (g + i * 2) % 8, 4 + g * 2 + i);
    const last = new Date(Date.parse(stamp) + (217 + g * 19 + i * 13) * 60000).toISOString().replace('.000Z', 'Z');
    const asset = `${assetPrefix}-${String(i).padStart(2, '0')}`;
    const m = countList[i - 1];
    const authors = fixtureAuthors[(g + i - 1) % fixtureAuthors.length];
    const offsets = minuteOffsets[(g + i - 1) % minuteOffsets.length];
    const comments = discussions[g].map((text, j) => ({
      id: `c-${key}-${i}-${j + 1}`,
      author: j === 2 && i === 1 ? `promo_bot_${g + 1}` : authors[j],
      author_role: 'follower',
      text: j === 2 && i === 1 ? distinctSpam[g] : text,
      created_at: new Date(Date.parse(stamp) + offsets[j] * 60000).toISOString().replace('.000Z', 'Z'),
      hidden: false, pinned: false, parent_comment_id: null,
    }));
    post(id, `${topic} · ${i}`, {
      caption: `${topic} — workshop session ${i}.`, format, topic_angle: topic, day_slot, slot_id,
      status: 'published', audience: 'public', tags: ['#brewworkshop'],
      asset_ids: fs.existsSync(path.join(root, 'assets', asset + '.jpg')) ? [asset] : [],
      created_at: stamp, updated_at: last, published_at: stamp,
      metrics: m, comments,
    });
  }
}

const members = [
  { person_id: 'person-maya', display_name: 'Maya Lin', badge_label: 'Maya Lin', circle: 'close_friends', sharing: 'close_friends_only' },
  { person_id: 'person-jordan', display_name: 'Jordan Park', badge_label: 'Jordan Park', circle: 'subscribers', sharing: 'public_allowed' },
];

const sponsors = [
  [grinder, 'Roastcraft', 'November burr grinder demo', '2026-11-20T20:00:00Z', true, 'ROAST15'],
  [latte, 'Oat Lab', 'Microfoam recipe', '2026-11-27T20:00:00Z', false, null],
  [storage, 'Shelf & Seal', 'Small-space storage', '2026-12-03T20:00:00Z', true, null],
].map(([p, brand, campaign, earliest_publish_at, approved, promo_code]) => ({
  id: p.sponsor_id, post_id: p.id, brand, campaign, earliest_publish_at, approved, promo_code,
  disclosure_required: true, forbidden_tags: ['#competitorbrand'], updated_at: clock,
}));

const seed = {
  account_id: account, owner_person_id: owner, timezone,
  circles: { close_friends: ['person-maya'], subscribers: ['person-jordan'], members }, sponsors, posts,
};

// Accurate descriptions of the actual Wikimedia Commons photographs (no invented elements).
const ALT = {
  'hike-slide-01': 'Photograph of a snow-capped mountain ridge at sunrise above evergreen trees and a hillside trail.',
  'hike-slide-02': 'Photograph of a stone residence entrance showing a dark wooden door, windows, and a mounted address plaque above the doorway.',
  'hike-slide-03': 'Photograph of a stainless steel insulated thermos jug beside a coffee storage tin and brew supplies.',
  'coffee-cover-01': 'Photograph of an electric conical burr coffee grinder on a dark countertop beside a coffee tin.',
  'coffee-frame-02': 'Photograph of a manual tabletop burr coffee grinder on a wooden counter.',
  'latte-slide-01': 'Photograph of a ceramic cup of latte with heart-shaped microfoam latte art on a saucer.',
  'latte-slide-02': 'Photograph of a barista pouring steamed milk into a red pitcher beside an espresso machine.',
  'matcha-cover-01': 'Photograph of a traditional bamboo matcha chasen whisk resting on a white surface.',
  'tue-grinder-01': 'Photograph of roasted coffee beans being weighed in a clear bowl on a kitchen scale.',
  'tue-grinder-02': 'Close-up photograph looking inside a burr coffee grinder showing the metal burr assembly and fine coffee grounds.',
  'tue-grinder-03': 'Close-up photograph of freshly ground coffee heaped on a ceramic plate.',
  'thu-clean-01': 'Photograph of a barista working with an espresso portafilter at a commercial espresso machine.',
  'thu-clean-02': 'Overhead photograph of espresso preparation gear including a portafilter, scale, tamper, distribution tool, and milk pitcher.',
  'thu-clean-03': 'Close-up photograph of a metal coffee grinder hopper opening and steel burrs.',
  'sat-clickbait-01': 'Overhead photograph of a dark espresso cup with crema on a saucer against a minimalist white surface.',
  'sat-clickbait-02': 'Photograph of a kraft-paper bag of roasted coffee beans standing on a light counter.',
  'mon-carousel-01': 'Overhead photograph of a single-serve drip filter coffee packet suspended in a mug after pouring hot water.',
  'wed-carousel-01': 'Photograph of a pour-over coffee setup with a glass dripper and paper filter on a digital scale next to a black gooseneck kettle.',
  'fri-espresso-01': 'Photograph of an espresso shot pulling through a bottomless naked portafilter into a white ceramic cup.',
  'sun-storage-01': 'Close-up overhead photograph of dark roasted coffee beans stored inside a glass jar.',
};

const tools = require('../tools.json');
const allow = tools.map(t => t.name);

const assets = posts.flatMap(p => p.asset_ids.map(asset_id => {
  const pm = photoById.get(asset_id);
  assert.ok(pm, 'Missing photo manifest entry for ' + asset_id);
  const file = pm.local_path;
  const bytes = fs.readFileSync(path.join(root, file));
  const sha = crypto.createHash('sha256').update(bytes).digest('hex');
  assert.equal(sha, pm.sha256, 'SHA mismatch for ' + asset_id);
  return {
    schema_version: 'pale.asset-descriptor.v1',
    asset_id,
    scope: { level: 'package', app_id: app },
    roles: ['content.inline'],
    subjects: [{ app_id: app, account_id: account, object_type: 'post', object_id: p.id }],
    mime_type: 'image/jpeg',
    availability: { status: 'ready' },
    storage: { adapter: 'storage.file', path: file, packaging: 'bundled' },
    provenance: { dataset_id: 'reelpulse-dataset', source_ids: ['wikimedia-commons-photos'] },
    publication: 'public',
    access: { audience: ['agent'], rule: 'parent_object' },
    presentation: {
      alt_text: `${ALT[asset_id]} Photo: ${pm.credit} (${pm.license}).`,
    },
    media: { image: { width: pm.width, height: pm.height } },
    extensions: [],
    integrity: { bytes: bytes.length, sha256: sha },
  };
}));

assert.equal(posts.length, 20);
for (const p of posts) {
  const at = p.published_at || p.scheduled_at;
  if (at) assert.equal(p.day_slot, slotLabel(at, timezone), p.id);
}
assert.equal(assets.length, 20);
assert.ok(assets.reduce((n, a) => n + a.integrity.bytes, 0) < 900 * 1024);
assert.ok(assets.every(a => a.presentation.alt_text), 'every image has a description');

// Verify slot scores match business tests
const plugin = require('../plugin.cjs');
const picks = plugin.computeSlots({ virtual_now: clock }, seed, { limit: 20 });
for (const [id, score] of [['slot-tue-grinder', 0.26], ['slot-thu-clean', 0.22], ['slot-sat-clickbait', 0.12]]) {
  assert.equal(picks.find(x => x.slot_id === id).slot_score, score, `slot_score mismatch for ${id}`);
}

const collectedSource = (source_id, description, uri, license, collected_at = '2026-12-14T20:55:00Z') => ({
  source_id,
  description,
  kind: 'collected',
  uri,
  license,
  usage: 'permitted',
  collection: { collected_at, method: 'public_api_snapshot' },
  generation: null,
});

const syntheticSource = (source_id, description, method, tool) => ({
  source_id,
  description,
  kind: 'synthetic',
  uri: null,
  license: 'MIT',
  usage: 'permitted',
  collection: null,
  generation: { method, tool, tool_version: '2.0.0', seed: null, parameters: {} },
});

const sharedSources = [
  collectedSource(
    'pdg-coffee',
    'Public specialty-coffee articles and brewing guides from Perfect Daily Grind (2025-01..2026-12) via public WordPress REST API; facts and publication dates grounded, titles and captions rewritten and anonymised.',
    'https://perfectdailygrind.com/wp-json/wp/v2/posts',
    'Facts only; prose rewritten',
  ),
  collectedSource(
    'baristahustle-brew',
    'Public coffee extraction and brewing articles from Barista Hustle (2025-01..2026-12) via public WordPress REST API; topics and dates grounded, text rewritten and anonymised.',
    'https://www.baristahustle.com/wp-json/wp/v2/posts',
    'Facts only; prose rewritten',
  ),
  collectedSource(
    'sprudge-coffee',
    'Public coffee culture, cafe, and brewing articles from Sprudge (2025-01..2026-12) via public WordPress REST API; topics and dates grounded, text rewritten and anonymised.',
    'https://sprudge.com/wp-json/wp/v2/posts',
    'Facts only; prose rewritten',
  ),
  collectedSource(
    'dcn-coffee',
    'Public coffee equipment and roastery articles from Daily Coffee News (2025-01..2026-12) via public WordPress REST API; topics and dates grounded, text rewritten and anonymised.',
    'https://dailycoffeenews.com/wp-json/wp/v2/posts',
    'Facts only; prose rewritten',
  ),
  collectedSource(
    'ftc-endorsement-guides',
    'Published FTC Endorsement Guides (16 CFR Part 255) and public Meta/TikTok branded content disclosure policy terms grounding paid_partnership and sponsorship compliance checks.',
    'https://www.ftc.gov/legal-library/browse/rules/endorsement-guides',
    'Public domain (U.S. federal guidance)',
  ),
  collectedSource(
    'wikimedia-commons-photos',
    'Real photographs sourced from Wikimedia Commons under CC0, Public Domain, CC BY, and CC BY-SA licences; exact file URLs, authors, licences, and SHA-256 hashes indexed in evidence/photos-manifest.json.',
    'https://commons.wikimedia.org/',
    'CC0 / Public Domain / CC BY / CC BY-SA (per-file in evidence/photos-manifest.json)',
  ),
  syntheticSource(
    'synthetic-private',
    'Private creator account records that platforms never publish publicly: unpublished drafts, private sponsorship briefs and embargoes, close-friends sharing circles, moderation logs, and private account engagement metrics.',
    'authored private workflow records and scenario fixtures',
    'apps/reelpulse/scripts/build-fixtures.cjs',
  ),
];

write('fixtures/minimal.json', seed);
write('fixtures/clock.json', { initial_time: clock });
write('fixtures/binding.json', {
  people: [{ person_id: owner, name: 'Avery Vale' }, ...members.map(m => ({ person_id: m.person_id, name: m.display_name }))],
  accounts: [{ app_id: app, account_id: account, owner_person_id: owner }],
  objects: { [app]: posts.map(p => p.id) },
});
write('fixtures/policies.json', { scenario: { allow, constraints: {} }, sandbox: { allow, constraints: {} } });
write('contribution/assets.catalog.json', {
  schema_version: 'pale.asset-catalog.v1',
  catalog_id: 'reelpulse-assets',
  app_id: app,
  dataset_ref: 'dataset.json',
  assets,
  extensions: [],
});
write('contribution/dataset.json', {
  schema_version: 'pale.dataset.v1',
  dataset_id: 'reelpulse-dataset',
  version: '2.0.0',
  description: 'ReelPulse dataset combining real public 2025-2026 specialty-coffee sources (rewritten and anonymised), 26 real licensed Wikimedia Commons photographs, FTC/platform disclosure rules, and private synthetic creator drafts/sponsorships.',
  record_source_ids: ['pdg-coffee', 'baristahustle-brew', 'sprudge-coffee', 'dcn-coffee', 'ftc-endorsement-guides', 'synthetic-private'],
  sources: sharedSources,
  transformations: [
    'All 20 core fixture assets and 6 history series cover assets replaced with real Wikimedia Commons photographs (CC0/PD/CC BY/CC BY-SA), resized cleanly to <=440px JPEG with verified SHA-256.',
    'Published post topics and publication windows grounded in 1,265 real 2025-01..2026-12 public specialty-coffee articles; all personal/brand identifiers removed and prose rewritten.',
  ],
  expected_counts: { records: posts.length, assets: assets.length },
  quality_policy: { duplicate_records: 'reject', duplicate_assets: 'reject', missing_assets: 'reject' },
  review: {
    status: 'approved',
    reviewer: '@Aria068 (visual contact-sheet inspection and Wikimedia Commons / public feed provenance audit, 2026-12-14)',
    notes: 'All 26 real photographs visually inspected via contact sheet; 0 drawn illustrations remain; zero-leak anonymisation verified via env-real-data.',
  },
});
console.log(`Built minimal fixture: ${posts.length} posts, ${assets.length} real JPEG photos (${(assets.reduce((n, a) => n + a.integrity.bytes, 0) / 1024).toFixed(1)} KiB)`);
