# Faltu AI pitch deck

Interactive HTML deck for a 5-minute pitch. **All the slide content is in `slides.md.js`.** It's plain markdown wrapped in one line of JS so the deck works by double-clicking. Rules: no backticks inside it, and write component fences as `~~~` instead of three backticks. The code is in `js/` and the styling in `css/deck.css`.

## Run
Double-click `index.html` in the repo root. You don't need a server. Fonts and the live demo still need internet; without it the deck falls back to system fonts, and the demo can switch to screenshots.

## Presenting
| Key | Action |
|---|---|
| → / Space | next slide · ← previous |
| N | speaker notes, with the target time for each slide |
| T | start or pause the 5:00 timer · Shift+T resets it |
| O | overview grid · F fullscreen · ? help |

On the demo slide, use the tab buttons above the app. **Clicking inside the app captures the keyboard**, so click the dark border before pressing → again. The `● Live` button switches to screenshots if the Wi-Fi fails.

## Images and placeholders
Drop files into `assets/` with these names and they appear on their own:
- `logo.png`: title slide
- `quote-1.png` … `quote-3.png`: headshots or logos for the quote cards
- `demo-overview.png`, `demo-outcomes.png`, `demo-costs.png`, `demo-reliability.png`: offline fallback for the demo

Text placeholders are written `[[LABEL: hint]]` in `slides.md.js`. Replace them with real text.

## Content syntax (slides.md.js)
- `---` on its own line separates slides
- `<!-- layout: title | time: 0:30 -->` at the top of a slide. Layouts: `default`, `title`, `statement`, `demo`, `appendix`
- `Note:` on its own line starts the speaker notes
- Components, written as `~~~name` fenced blocks with `|`-separated columns:
  - `stats`: value | label | source
  - `quotes`: quote | attribution | image
  - `chips`: one item per line
  - `pillars`: n | title | subtitle | detail | evidence
  - `flow`: icon | step | description
  - `cards`: icon | title | text
  - `practice`: `## Outcomes` rows (name | before | after | rework% | note), `## Costs` rows (name | model | share% or - | desc), `## Reliability` with `Personas:` / `Attacks:` lists separated by `·`. Lines starting with `>` become callouts
  - `demo`: base URL on the first line, then label | path | screenshot
- `::: callout` … `:::` makes a highlighted box
