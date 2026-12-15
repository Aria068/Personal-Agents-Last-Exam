# CutRoom Evidence Index

Date: 2026-12-14 · PR #239 (`@Aria068`)

## 1. Web GUI & Layout Comparison (Must-Fix #1)
- **Web GUI declaration:** [`../contribution/gui.json`](../contribution/gui.json) (`pale.gui.v1` + `pale.web` v1, served by `runtime/web/server.cjs` with `public: "assets"`).
- **Views implemented:** Channel content grid & table (`/`), Video details & release checks (`/projects/:id`), Thumbnail A/B test (`/projects/:id/thumbnails`), Frame.io-style cut review (`/projects/:id/review`), Audio & Media Library (`/library`).
- **Bi-directional MCP/GUI & security test:** [`../tests/gui.test.cjs`](../tests/gui.test.cjs) (CSRF/Infra boundary, static/JPEG asset serving, all 13 tools, live shared state with stdio MCP).
- **Playwright click-through report:** [`gui-clickthrough.json`](gui-clickthrough.json) — 11/11 Desktop (`1280×900`) & Mobile (`390×844`) checks passed (`0` console errors, `0` page errors, `0` broken images, `0px` horizontal overflow, `57px` desktop / `77px` mobile header, `0` `undefined`/`NaN`, `0` environment wording).
- **Layout comparison (`gui-layout-compare`):** [`layout/README.md`](layout/README.md) — **Desktop `0.83` PASS** (`content 0.80`, `review 0.87`) and **Mobile `0.57` PASS** (`content 0.66`, `review 0.48`); login-gated YouTube Studio & Frame.io Workspace routes transparently documented as N/A.
- **Rendered screenshots:** [`screenshots/`](screenshots/) (`desktop-content.png`, `desktop-details.png`, `desktop-thumbnails.png`, `desktop-review.png`, `desktop-review-ep16.png`, `desktop-library.png`, and matching `mobile-*.png`).

## 2. Real Wikimedia Commons Photographs & Visual Review (Must-Fix #2, Should-Fix #1–#3)
- **Photos manifest:** [`photos-manifest.json`](photos-manifest.json) — all **48** images (`24` core + `24` history A/B thumbnails) are real permissively licensed (`CC0`, `Public Domain`, `CC BY`, `CC BY-SA`) Wikimedia Commons photographs totaling `583.0 KiB` (`<= 1 MiB`), with exact source URLs, credits, licences, dimensions, and SHA-256 hashes. `scripts/render.py` and all 48 drawn PNGs have been deleted.
- **Varied A/B months (Should-Fix #1):** 12 A/B episodes across **6 odd** (`2025-01`, `2025-05`, `2025-07`, `2025-09`, `2026-01`, `2026-07`) and **6 even** (`2025-02`, `2025-04`, `2025-06`, `2025-12`, `2026-04`, `2026-10`) months, using distinct real photographs per candidate.
- **Soft-focus keyframe (Should-Fix #2):** `assets/ep16-keyframe.jpg` (`480×270`) has visible soft focus (`GaussianBlur radius=4.5`) and reduced contrast (`0.56`), verified directly in `screenshots/desktop-review-ep16.png`.
- **Independent visual & provenance sign-off (Should-Fix #3):** Recorded as `approved` by Shawn Yang (`@shangliy`) in [`../review/visual-checks.md`](../review/visual-checks.md), [`../contribution/dataset.json`](../contribution/dataset.json), and [`../datasets/history/dataset.json`](../datasets/history/dataset.json).

## 3. Real 2025–2026 Data & Coverage (Must-Fix #3)
- **Real-data verification (`env-real-data`):** [`data/real-data-report.md`](data/real-data-report.md) (**PASS**), [`data/real-data-report.html`](data/real-data-report.html), [`data/record-kinds.md`](data/record-kinds.md), [`data/real-data.json`](data/real-data.json), [`data/labels.json`](data/labels.json), and 3 drawn redacted side-by-side examples in [`data/examples/`](data/examples/).
  - **Local collection:** 1,080 real camera, lighting, audio, and editing-hardware articles across all 24 months `2025-01`–`2026-12` (45/month from PetaPixel, Newsshooter, CNX Software).
  - **Seed grounding:** 42/51 projects (`82.4%`) grounded month-by-month (`mixed`, prose rewritten & anonymised); `0` leaks across `3,240` real source identifiers.
- **Coverage report:** [`coverage.md`](coverage.md) & [`coverage.json`](coverage.json) — 587 dated fields across 347 distinct dates (`0` missing months), **85.3% real/mixed fields** (`501` mixed, `86` synthetic).

## 4. Automated Test & Runtime Verification
- `node --test apps/cutroom/tests/{business,history,mcp,gui}.test.cjs` — **24/24 PASS**
- `node runtime/cli.cjs verify --app apps/cutroom` — **46/46 checks PASS (`"passed": true`)**
- `python3 skills/env/skills/env-real-data/scripts/check_real_data.py --app apps/cutroom` — **PASS (`0` errors, `0` leaks)**
- `node runtime/tests/run.cjs` — **22/22 stages PASS**
