# CutRoom GUI Layout Comparison (`gui-layout-compare`)

Date: 2026-12-14 · Viewports: Desktop `1280×900` and Mobile `390×844` · Tool: `skills/env/skills/gui-layout-compare/scripts/{layout_facts.py,layout_compare.py}`

## Summary of results

| Viewport | Public reference pages (`youtube.com`) | CutRoom routes | Page scores | Average | Result |
| --- | --- | --- | --- | ---: | --- |
| **Desktop (`1280×900`)** | `content`: `https://www.youtube.com/@MKBHD/videos`<br>`review`: `https://www.youtube.com/watch?v=M7lc1UVf-VE` | `/` (Channel content)<br>`/projects/ep14/review` (Frame.io-style review stage) | `content`: **0.80**<br>`review`: **0.87** | **0.83** | **PASS** (`>= 0.50`) |
| **Mobile (`390×844`)** | `content`: `https://www.youtube.com/@MKBHD/videos`<br>`review`: `https://www.youtube.com/watch?v=M7lc1UVf-VE` | `/` (Channel content)<br>`/projects/ep14/review` (Frame.io-style review stage) | `content`: **0.66**<br>`review`: **0.48** | **0.57** | **PASS** (`>= 0.50`) |

## Account-gated studio pages recorded as N/A

| CutRoom view | Target reference surface | Status | Reason |
| --- | --- | --- | --- |
| Video details & release checks (`/projects/:id`) | `https://studio.youtube.com/video/<id>/edit` | **N/A** | Redirects to Google Account sign-in (`accounts.google.com`); unauthenticated public DOM capture is unavailable. Verified instead via Playwright click-through (`evidence/gui-clickthrough.json`) and Desktop/Mobile screenshot inspection (`evidence/screenshots/{desktop,mobile}-details.png`). |
| Thumbnail A/B test (`/projects/:id/thumbnails`) | `https://studio.youtube.com/video/<id>/edit` (Test & Compare) | **N/A** | Creator-only authenticated YouTube Studio workflow; verified via Playwright click-through and Desktop/Mobile screenshots (`evidence/screenshots/{desktop,mobile}-thumbnails.png`). |
| Audio & Media Library (`/library`) | `https://studio.youtube.com/channel/<id>/music` | **N/A** | Creator-only authenticated YouTube Studio Audio Library; verified via Playwright click-through and Desktop/Mobile screenshots (`evidence/screenshots/{desktop,mobile}-library.png`). |
| Frame.io workspace review (`/projects/:id/review`) | `https://app.frame.io/` | **N/A** | Requires Adobe / Frame.io workspace login; compared structurally against YouTube's public two-column watch player + comments page (`0.87` Desktop, `0.48` Mobile) and verified via Desktop/Mobile screenshots (`evidence/screenshots/{desktop,mobile}-review.png`, `desktop-review-ep16.png`). |

## Artifacts

- Desktop comparison: [`layout-compare.txt`](layout-compare.txt), [`report/index.html`](report/index.html), [`reference.json`](reference.json), [`candidate.json`](candidate.json)
- Mobile comparison: [`layout-compare-mobile.txt`](layout-compare-mobile.txt), [`report-mobile/index.html`](report-mobile/index.html), [`reference-mobile.json`](reference-mobile.json), [`candidate-mobile.json`](candidate-mobile.json)
