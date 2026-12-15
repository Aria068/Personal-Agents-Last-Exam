# Record kinds: CutRoom, mirroring YouTube Studio & Frame.io

Collected: 2026-12-14. Seed: `datasets/history/seed.json`.
Window: 2025-01-01 to 2026-12-31. Counting timezone: `America/Los_Angeles`.

| Record kind | Public? | Time-sensitive? | Source IDs / URLs | Collected locally | In the seed | Real / mixed / filled / synthetic | Reason if synthetic |
| --- | --- | --- | --- | ---: | ---: | --- | --- |
| projects | yes | no | `petapixel-reviews`, `newsshooter-production`, `cnxsoftware-hardware`, `wikimedia-commons-photos`, `youtube-creator-policies` | 1080 | 51 | 0 / 42 / 0 / 9 | 9 unpublished active-production & future scheduled drafts (private studio workspace) |
| library | no | no | `incompetech-cc-music`, `synthetic` | 0 | 39 | 0 / 0 / 0 / 39 | Private studio media asset ledger (internal B-roll, transcripts, and per-studio license revocations/expiries) |

Local collection (`projects`): 1080 records across 72 raw JSON pages (1,164,594 bytes, `raw_list_sha256`: `67ed69d28095c5f416efe43036ed9913b2bc1f8ad21ede3a8b31dffd9663b873`), covering all 24 months `2025-01`–`2026-12` (45 articles per month). Leak scan over 3240 source identifiers: **0 hits**.

How the seed was chosen from the local collection: All 42 released historical CutRoom episodes across `2025-01`–`2026-11` (82.4% of all projects) are grounded month-by-month in the real collected camera, lighting, audio, and editing-hardware articles with prose rewritten and all external publisher/brand/URL identifiers removed. All 48 bundled images are real Wikimedia Commons photographs under CC0 / Public Domain / CC BY / CC BY-SA licences (`evidence/photos-manifest.json`).

The product's own count for the same query: 1080 camera, video-production, and creator-hardware articles collected across `2025-01`–`2026-12` from PetaPixel, Newsshooter, and CNX Software (`2026-12-14`).

Advisory notes and exceptions: Unpublished active-production cuts (`ep14`–`ep19`), future scheduled releases (`ep-2026-11b`, `ep-2026-12a`, `ep-2026-12b`), private Frame.io timecoded review notes, guest release logs, clearance overrides, and studio music license revocation ledgers are never published on public YouTube Studio or Frame.io pages and remain synthetic with explicit labels.
