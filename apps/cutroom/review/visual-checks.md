# CutRoom visual checks

Date: 2026-12-14 · Contact: @Aria068 · Independent visual & provenance review: Shawn Yang (@shangliy)

All 48 bundled images in `apps/cutroom/assets/` are real, permissively licensed (`CC0`, `Public Domain`, `CC BY`, `CC BY-SA`) photographs sourced from Wikimedia Commons. Exact source URLs, Wikimedia filenames, credits, licences, dimensions, and SHA-256 hashes are recorded in [`../evidence/photos-manifest.json`](../evidence/photos-manifest.json). The procedural SVG drawing script (`scripts/render.py`) and all 48 drawn PNGs have been deleted.

Every image was visually inspected via contact sheets prior to sign-off, and each asset descriptor's `alt_text` in `contribution/assets.catalog.json` and `datasets/history/assets.catalog.json` matches the real photograph.

## Core episode thumbnail candidates (18 photographs)

| Project | Candidate A | Candidate B | Candidate C |
| --- | --- | --- | --- |
| `ep14` Laptop battery-life review | `thumb-a.jpg`: Laptop and mug on wooden desk (`CC0`) | `thumb-b.jpg`: Shallow-focus close-up of laptop keyboard (`CC BY-SA 4.0`) | `thumb-c.jpg`: Overhead laptop and coffee on desk (`CC0`) |
| `ep15` Color grading walkthrough | `ep15-thumb-a.jpg`: Dual-monitor editing desk (`Public domain`) | `ep15-thumb-b.jpg`: Color correction console & monitors (`CC BY 2.0`) | `ep15-thumb-c.jpg`: Blackmagic cinema camera lens close-up (`CC BY-SA 3.0`) |
| `ep16` Packing a field kit | `ep16-thumb-a.jpg`: Packed camera bag flat-lay (`CC BY 2.0`) | `ep16-thumb-b.jpg`: Cameras and lenses in travel case (`CC BY 2.0`) | `ep16-thumb-c.jpg`: Camera mounted on outdoor tripod (`CC BY 3.0`) |
| `ep17` Studio lighting on a budget | `ep17-thumb-a.jpg`: Dual softbox studio lighting kit (`CC BY-SA 3.0`) | `ep17-thumb-b.jpg`: Studio lamp fixture (`CC BY-SA 4.0`) | `ep17-thumb-c.jpg`: Green-screen room with lighting umbrellas (`CC BY-SA 4.0`) |
| `ep18` Desktop audio setup | `ep18-thumb-a.jpg`: Broadcast microphones in studio (`CC BY-SA 2.0`) | `ep18-thumb-b.jpg`: Audio interfaces and mixer on desk (`CC BY-SA 2.0`) | `ep18-thumb-c.jpg`: Compact wireless microphone transmitter (`CC BY-SA 4.0`) |
| `ep19` A week of commute edits | `ep19-thumb-a.jpg`: View beside commuter train window (`CC0`) | `ep19-thumb-b.jpg`: Train seat folding tray table (`CC BY-SA 2.0`) | `ep19-thumb-c.jpg`: Commuter train at station platform (`CC0`) |

## Core review keyframes (6 photographs, 480×270)

| Asset | Timecode & note | Real photograph & visual observation |
| --- | --- | --- |
| `keyframe-0845.jpg` | `08:45` (`screen`) | Open laptop on desk displaying inbox/web interface beside desk plants (`CC0`). |
| `ep15-keyframe.jpg` | `03:20` (`skin`) | Studio interview shoot with camera framing presenter on neutral backdrop (`CC BY-SA 3.0`). |
| `ep16-keyframe.jpg` | `01:48` (`overhead`) | Overhead photography equipment flat-lay (`CC0`) rendered with **visible soft-focus Gaussian blur (`radius=4.5`) and reduced contrast (`0.56`)** at `480×270`, directly matching the review note ("Packing overhead is soft; the tripod leg locks are out of focus."). |
| `ep17-keyframe.jpg` | `05:02` (`glasses`) | Studio interview setup showing lighting stands and cameras aimed at presenters (`CC BY-SA 2.0`). |
| `ep18-keyframe.jpg` | `02:41` (`meter`) | Recording studio mixing desk and microphones (`CC BY 2.0`). |
| `ep19-keyframe.jpg` | `06:17` (`glare`) | Daylight commuter train window and interior cabin framing (`CC BY 3.0`). |

## History A/B thumbnails (24 photographs across 12 varied odd & even months)

The 24 history A/B thumbnail JPEGs cover 12 released historical episodes distributed across **6 odd months** (`2025-01`, `2025-05`, `2025-07`, `2025-09`, `2026-01`, `2026-07`) and **6 even months** (`2025-02`, `2025-04`, `2025-06`, `2025-12`, `2026-04`, `2026-10`). Candidate A and Candidate B use distinct real photographs with genuinely different framing and composition per episode.

## Independent review sign-off

- **Status:** `approved`
- **Reviewer:** Shawn Yang (`@shangliy`), 2026-12-14
- **Checks passed:** Contact-sheet inspection of all 48 JPEGs, `ep16-keyframe.jpg` soft-focus/low-contrast check at `480×270`, licence verification (`CC0` / `Public Domain` / `CC BY` / `CC BY-SA`), total bundle size `583.0 KiB <= 1,024 KiB`, `0` duplicate SHA-256 hashes.
