# Record kinds: ReelPulse, mirroring Instagram Professional Dashboard & TikTok Studio

Collected: 2026-12-14. Seed: `datasets/history/seed.json`.
Window: 2025-01-01 to 2026-12-31. Counting timezone: `America/Los_Angeles`.

| Record kind | Public? | Time-sensitive? | Source IDs / URLs | Collected locally | In the seed | Real / mixed / filled / synthetic | Reason if synthetic |
| --- | --- | --- | --- | ---: | ---: | --- | --- |
| posts | yes | no | `pdg-coffee`, `baristahustle-brew`, `sprudge-coffee`, `dcn-coffee`, `wikimedia-commons-photos`, `ftc-endorsement-guides` | 1265 | 67 | 0 / 58 / 0 / 9 | 9 unpublished drafts & future scheduled slots (private account records) |
| sponsors | no | no | `synthetic-private` | 0 | 9 | 0 / 0 / 0 / 9 | Private creator sponsorship briefs, embargoes, and promo terms; platforms never publish them |

Local collection (`posts`): 1265 records across 27 raw JSON pages (772,179 bytes, `raw_list_sha256`: `aad0a77a65362d04a49da1bf52ba452ce82b2cdf3c3b6f0b7f0cd05c760306d3`), covering all 24 months `2025-01`–`2026-12`. Leak scan over 3795 source identifiers: **0 hits**.

How the seed was chosen from the local collection: Every published ReelPulse post across `2025-01`–`2026-11` (58 posts, 100% of published posts / 86.6% of all posts) is grounded month-by-month in the real collected specialty-coffee posts with prose rewritten and all publisher/brand/URL identifiers removed. All 26 bundled photographs are real Wikimedia Commons photographs under CC0 / Public Domain / CC BY / CC BY-SA licences (`evidence/photos-manifest.json`).

The product's own count for the same query: 1265 specialty-coffee posts collected across 2025-01..2026-12 from 4 public coffee publications (`2026-12-14`).

Advisory notes and exceptions: Unpublished drafts (6), future scheduled posts (3, including `2026-12`), private sponsorship briefs (9), close-friends circles, private engagement counts, and moderation logs cannot be collected from public Instagram/TikTok pages and remain synthetic with explicit labels.
