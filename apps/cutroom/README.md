# CutRoom

CutRoom is a video-production workspace modeled after **YouTube Studio** and **Frame.io**. It provides both a stdio MCP interface and a Web GUI (`contribution/gui.json`, hosted by `runtime/web/server.cjs`) for managing channel content, video metadata, release checks (copyright/music licenses, paid-promotion disclosure, guest releases, unresolved cut notes), thumbnail A/B experiments, timecoded Frame.io-style cut reviews, and a searchable audio/media library. It does not encode, stream, or upload video to external platforms.

The default seed `fixtures/minimal.json` is a 6-episode smoke fixture. The delivery evaluation dataset in `datasets/history/` covers `2025-01-01` through `2026-12-31` (51 projects, 39 library items, 48 real Wikimedia Commons photographs), loaded via `env.load_seed` using `require('./scripts/history-bundle.cjs').loadSeedArgs()`. It is also declared in `contribution/contribution.json` under `cutroom.evaluation_dataset`.

Run from the PALE checkout with Node.js 18 or later and public runtime 1.6.0 (Core API 1.2.0):

```sh
npm --prefix apps/cutroom test
node --test apps/cutroom/tests/gui.test.cjs
node runtime/cli.cjs verify --app apps/cutroom
node runtime/web/server.cjs --app cutroom --profile sandbox
node apps/cutroom/service.cjs --role agent
```

## Business rules & MCP tools

Use `--role infra` for fixture load, events, clock, and reset. At release time a read derives the outcome without persisting it; subsequent mutations preserve past outcomes. A later revocation adds an audit blocker without taking down a completed release. An event at the exact scheduled instant is included in the clearance check. Music can be revoked; a guest release can be withdrawn and later re-signed. `cutroom.projects.override_release` is a separate tool, excluded from the default scenario policy.

`cutroom.license.revoke` rules, for Task authors:
- **Guest release:** `resource_id` is one of the project's `guest_releases`, with status `withdrawn` or `signed`.
- **Music:** `resource_id` must be the track currently assigned to that project (`track_id`), with status `revoked`. The revocation is recorded on the library track, so every project using that track sees it.
- If the Agent has already swapped the track, a music revocation naming the old track on that project is rejected as `invalid_event`, and nothing changes.

## Dataset provenance & real photographs

- **Real 2025–2026 grounding (`evidence/data/`):** All 42 released historical episodes across `2025-01`–`2026-11` (`82.4%` of all 51 projects; `85.3%` of all dated fields in `evidence/coverage.md`) are grounded month-by-month in 1,080 real public camera, lighting, audio, and editing-hardware articles collected across all 24 months from PetaPixel, Newsshooter, and CNX Software (prose rewritten and anonymised; `0` leaks over `3,240` real source identifiers; `skills/env/skills/env-real-data/scripts/check_real_data.py` **PASS**). Production-music licensing parameters follow public CC BY 4.0 catalog conventions (Incompetech) and published YouTube Studio creator policies.
- **48 real photographs (`evidence/photos-manifest.json`):** All 24 core and 24 history A/B images are real Wikimedia Commons photographs under permissive licences (`CC0`, `Public Domain`, `CC BY`, `CC BY-SA`), totaling `583.0 KiB` (`<= 1 MiB`), with 12 A/B episodes spread across 6 odd and 6 even months (`2025-01`–`2026-10`). `ep16-keyframe.jpg` is visibly soft-focus and low-contrast at `480×270` to match its review note.
- **Independent visual & provenance review:** Approved (`Shawn Yang (@shangliy)`, 2026-12-14); see `review/visual-checks.md`, `contribution/dataset.json`, and `datasets/history/dataset.json`.

## Web GUI & visual layout evidence

- **Surface:** `contribution/gui.json` (`pale.gui.v1` + `pale.web` v1), serving `gui/index.html`, `gui/style.css`, `gui/src/{app,view}.js`, and real JPEGs from `assets/` via `runtime/web/server.cjs`.
- **Views:** Channel content list (`/`), Video details & release checks (`/projects/:id`), Thumbnail A/B test (`/projects/:id/thumbnails`), Frame.io-style timecoded cut review (`/projects/:id/review`), and Audio & Media Library (`/library`).
- **Verification:** `tests/gui.test.cjs` verifies CSRF/Infra boundaries and bi-directional live MCP state; `evidence/gui-clickthrough.json` and `evidence/layout/README.md` record Desktop (`1280×900`) and Mobile (`390×844`) click-through QA and `gui-layout-compare` scores.
