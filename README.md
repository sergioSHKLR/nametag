# V2V Name Tag

Free Veteran-to-Veteran name tag maker. Single-file HTML app for tablets. Generates a small alphanumeric QR and prints on a MUNBYN RW403B via USB from ChromeOS.

**Current label size:** 4 × 3 in (shipping/name-tag stock, 1″ core, single rolls ~$8–17 / 500).

## Features

- Wizard flow: name, branch, optional paygrade, hobbies (up to 8), VSOs (up to 5), optional title
- Double-tap to deselect
- localStorage persistence
- Desk scan mode (camera or paste) to reprint from an existing tag
- Small QR on the tag itself for fast reprint
- Print CSS sized for 4 × 3 in
- Free for personal or non-profit use

## Usage

Open `index.html` in Chrome on a tablet or ChromeOS. Walk the wizard. At the desk, scan the QR or use the Share code. Print from ChromeOS over USB to the MUNBYN.

## Archived

Older rank-device SVGs (under `ranks/`) and the original photo-printer layout are kept for reference but are not used by the current thermal flow. See `ARCHIVE.md`.

## License

Free for veterans and non-profit leaders. Not for commercial resale.


## Collar and shoulder devices

- `collar/` — metal collar rank pin SVGs (canonical for memorial / plate use).
- `shoulder/` — embroidered / shoulder-patch masters (scaffold; fill in next).
- `ranks/` — grade matrix SVGs used by the name-tag / us-ranks UI.

`ribbon-devices` (stars, oak, Battle E) live in https://github.com/sergioSHKLR/ribbon-devices — not here.
