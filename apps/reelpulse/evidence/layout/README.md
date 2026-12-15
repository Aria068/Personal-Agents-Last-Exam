# ReelPulse GUI Layout Comparison Evidence (`gui-layout-compare`)

- **Desktop Result (`1280×900`):** **average `0.60` over 2 public pages** (`post 0.71`, `profile 0.49`; pass mark `0.50`, ceiling `0.97`) → **`pass`**
  - Interactive HTML report: [report/index.html](report/index.html) · Summary: [layout-compare.txt](layout-compare.txt)
- **Mobile Result (`390×844`):** **average `0.52` over 2 public pages** (`post 0.83`, `profile 0.21`; pass mark `0.50`, ceiling `0.97`) → **`pass`**
  - Interactive HTML report: [report-mobile/index.html](report-mobile/index.html) · Summary: [layout-compare-mobile.txt](layout-compare-mobile.txt)
- **Host & runtime:** PALE `1.6.0` (`core_api_version: 1.2.0`, `runtime/web/server.cjs`, `pale.web` v1 with `root: "gui"`, `public: "assets"`, `spa: true`)
- **Dataset loaded:** Full 67-post `datasets/history/seed.json` + 26 real Wikimedia Commons photographs (`732.1 KiB`)
- **Browser:** Google Chrome (Playwright `--browser chrome`), settle time `2800 ms` (reference) / `2000 ms` (candidate)
- **Capture date:** `2026-12-14`, public unauthenticated Instagram coffee-creator pages; zero personal data.

## Measured Public Page Pairs & Account-Gated N/A Routes

| Route / View | Desktop (`1280×900`) | Mobile (`390×844`) | Reference URL (Instagram.com) | Candidate Route (ReelPulse) |
| --- | ---: | ---: | --- | --- |
| `profile` | **0.49** | **0.21** | `https://www.instagram.com/jameshoffmann/` | `/` |
| `post` | **0.71** | **0.83** | `https://www.instagram.com/jameshoffmann/p/_-kn6OBQqQ/` | `/posts/post-pub-tue-grinder-1` |
| `planner` | **N/A** | **N/A** | Meta Business Suite / TikTok Studio Planner requires a signed-in creator account | `/planner` (verified via Playwright click-through & screenshot) |
| `sponsors` | **N/A** | **N/A** | Instagram Branded Content / Partnership Ads requires a signed-in creator account | `/sponsors` (verified via Playwright click-through & screenshot) |
| `insights` | **N/A** | **N/A** | Instagram Professional Dashboard Insights requires a signed-in creator account | `/insights` (verified via Playwright click-through & screenshot) |
| `circles` | **N/A** | **N/A** | Instagram Close Friends / Subscribers management requires a signed-in account | `/circles` (verified via Playwright click-through & screenshot) |

## Transparent Notes on Unauthenticated Reference Overlays

1. **Instagram unauthenticated profile login sheet:** When viewed without signing in, Instagram overlays a sign-in banner/sheet over the profile header and wraps its 3-column grid rows in row containers (`list row width: 935` on desktop, `cards across: 1×390` and `content starts at: -` on mobile). All non-overlay structural facts align closely: desktop `top bar height` `60 vs 60` (`100%`), `cards across` `3 vs 3` (`100%`), `card width` `306 vs 311` (`98%`), desktop `picture share` `47% vs 50%` (`94%`), and mobile `picture share` `56% vs 63%` (`89%`).
2. **Post view alignment:** On desktop, both Instagram and ReelPulse render a `60 px` top bar (`100%`), a 2-column post viewer (`columns 2 vs 2`, `100%`), and a 3-column "More posts" grid underneath (`cards across 3 vs 3`, `100%`, `card width 306 vs 311`, `98%`), scoring **`0.71`**. On mobile (`390×844`), ReelPulse's `post` view scores **`0.83`** (`top bar height 112 vs 116`, `97%`; `content width 348 vs 327`, `94%`).
3. **Click-through & screenshots:** Full interactive verification (carousel navigation, comment reply validation + posting, pinning, hiding spam, sponsor compliance error checks, reload/Back/Forward, and zero-overflow/zero-`undefined` checks across desktop and `390×844`) is committed in `../gui-clickthrough.json` and `../screenshots/`.
