# OSOM «أوسوم»: brand and interface rules

Short and practical. If a rule here and the code disagree, fix one of them.

## Idea

Everything is drawn from one square-Kufic unit: the cell that draws «و» (Arabic "and"). The same unit makes the symbol,
the «أوسوم» lettering and the Latin OSOM, the research grid behind researcher screens, the ten progress cells, the gold
"you are here" point, and «ونّوس», the children's companion (the counter-square of the «و» stepped out to play).

- **Symbol:** the «و» mark. Square ring with a 45-degree tail. SVG only (`Hub.waw()`), never a font glyph.
- **Lettering:** «أوسوم» in square-Kufic lettering and OSOM in five-row Kufic Latin, both inline SVG in `index.html`
  (rail lockup) and in the share images. The geometry comes from one generator (unit cells; tails share the symbol's slope).
- **Three audiences, one token set:** researchers sit on the Kufic grid (precise, quiet); specialists and parents get warm
  washes and carnelian for people; children get the faience-wash ground, gold stars and «ونّوس».
- **The curve:** the item characteristic curve appears only where something is measured (the welcome's five research
  questions, the psychometrics lab). Progress is never drawn as a curve: it is ten cells.

## Palette

Hand-set from the approved boards; `node hub/tools-palette.mjs` prints every step with its OKLCH values.

| Role | Light | Dark | Job |
|---|---|---|---|
| Brand | Faience `#0A6E73` | Faience glow `#4FBFB5` | Identity, done states, links, selected nav |
| Ground | Alabaster `#F2F1EB` | Kohl `#0A1314` | Page |
| Ink | `#0E1A1B` | `#F1F0EA` | Text |
| Action | Gold `#D6A23C` with ink text | same | The only primary-button colour, "you are here", data highlight |
| People | Carnelian `#C2452B` | `#E8836A` | Avatars and warmth. Never a state |
| Status | success text `#2A7440` (fills `#3C9A57`), error `#7A1630` | `#7CC48A`, `#FFCAD3` | Always with an icon and words |
| Rail | Kohl `#0A1314` | `#070D0E` | The navigation rail, top bar and tab bar, in both themes |
| Section blocks | gold, faience `#0A6E73`, light faience `#8FD3CA`, sand `#E6D5B0`, faience wash `#C9E8E3` | same | Decorative tiles in sections; green and carnelian are kept for status and people |

Legacy scale names from the first identity (`--violet-*`, `--saffron-*`, `--teal-*`, `--coral-*`, `--mint-*`, `--neutral-*`)
are mapped onto faience, gold, carnelian, green and kohl, so older section rules cannot bring the old palette back.
New rules use the semantic tokens: `--bg --surface --surface-2 --well --line --line-2 --ink --ink-2 --ink-3 --brand
--on-brand --brand-wash --accent --accent-hi --on-accent --gold-ink --link --focus --status --status-wash --bad
--warn-wash --people --people-wash --kid-bg --kid-ink --kid-ink-2` and the rail tokens `--rail-*`.

### Rules

- One primary action per view, in gold with ink text. Faience means identity and "done", never a button fill.
- State is never colour alone: pair it with an icon, a number or words.
- No multi-hue gradients, no glass blur, no cursor glows. Depth comes from the kohl rail, the grid and the 3D «و».
- Every new text/background pair goes into `tools-contrast.mjs` and must pass: 4.5:1 for text, 3:1 for large text, icons and borders.

## Type

| Role | Family | Notes |
|---|---|---|
| Headlines (`.mega`) | Alexandria 300 with the emphasis in 800 faience | `clamp(2.1rem, 1rem + 4.2vw, 4.6rem)` |
| Titles | Alexandria 600 | |
| Text and interface | IBM Plex Sans Arabic 400 / 600 | 1rem, leading 1.75 |
| Numbers, dates, data | IBM Plex Mono 400 / 500 (Latin subset) | `--mono` |
| Wordmark | SVG lettering | not a font |

Western digits everywhere in the interface; add `.num` where digits align. Never split Arabic by letter for animation.

## Charts (`hub/charts.js`, `Hub.charts`)

Inline SVG or HTML, CSP-safe, numbers only from stored data, each with an `aria-label` summary and a "show as table" view.

- `cells({items, label, doneWord, hereWord, todoWord})`: stage cells; done = brand, first open = gold "you are here".
- `timeline({events, label, what})`: dated marks on one axis; time runs right to left in Arabic, left to right in English.
- `rings({weeks, keys, label, caption})`: growth rings, one ring per week, one arc per session, coloured by activity.
- `dumbbell({rows, min, max, beforeWord, afterWord})`: before and after on one scale.
- `bars({bars, label})`: counts per period.

Categorical colours (validated for colour-vision separation and 3:1 against the card, in this fixed order):
light `#009498 #B8801A #6A4FB0 #C8442A #3D7FBF`, dark `#00A9A2 #C78B28 #9281E1 #DE6B4F #5497D9` (`--c1` to `--c5`).

## Language

`hub/i18n.js` holds the interface strings in Modern Standard Arabic (default), Egyptian Arabic and English.
`Hub.t(key, vars)`, `Hub.tn(key, n)` for plurals, `Hub.lang()` returns `ar`, `eg` or `en`; `Hub.i18n.add({...})` lets a
section register its own strings. Indexable content is MSA and English only; Egyptian is an interface option.
Sections whose text is still Arabic only keep Arabic direction inside the English interface (`MODS[name].i18n`).

## Motion

Motion explains (what changed, where it went), it never blocks; transform and opacity only; one orchestrated entrance per
view (the welcome curve draws itself and its five points land in order; the ten cells fill in order), then stillness.
Under `prefers-reduced-motion` everything is instant. The app works with the animation files missing.

### Helpers for section files

| Attribute | Effect |
|---|---|
| `data-reveal` | Fades and rises into place when it scrolls into view |
| `data-reveal="words"` | Headline words rise out of a mask one after another |
| `data-stagger="80"` | Direct children enter one after another |
| `data-count="12"` | The number rolls like an odometer up to the value |
| `data-d="120"` | Entrance delay in ms for elements that already animate in |

From script: `HubMotion.burst(el, 12)`, `HubMotion.celebrate()`, `HubMotion.turn(el)`.

## Contrast audit

Generated by `node hub/tools-contrast.mjs --md`.

### light

| Pair | Needs | Ratio | |
|---|---|---|---|
| body text on page | 4.5:1 | 15.70:1 | pass |
| body text on card | 4.5:1 | 17.76:1 | pass |
| body text on raised card | 4.5:1 | 16.42:1 | pass |
| secondary text on page | 4.5:1 | 9.54:1 | pass |
| secondary text on card | 4.5:1 | 10.79:1 | pass |
| secondary text on raised card | 4.5:1 | 9.97:1 | pass |
| hints and captions on page | 4.5:1 | 5.61:1 | pass |
| hints and captions on card | 4.5:1 | 6.35:1 | pass |
| hints on raised card | 4.5:1 | 5.87:1 | pass |
| links on page | 4.5:1 | 5.32:1 | pass |
| links on card | 4.5:1 | 6.02:1 | pass |
| rail: wordmark and active text | 4.5:1 | 16.48:1 | pass |
| rail: nav item | 4.5:1 | 12.26:1 | pass |
| rail: captions | 4.5:1 | 7.63:1 | pass |
| rail: current item | 4.5:1 | 6.98:1 | pass |
| rail: gold marker | 3:1 | 8.15:1 | pass |
| primary button label | 4.5:1 | 7.69:1 | pass |
| primary button label, hover | 4.5:1 | 10.70:1 | pass |
| gold labels on card (tile labels, "you are here") | 4.5:1 | 6.10:1 | pass |
| gold labels on page | 4.5:1 | 5.39:1 | pass |
| status text on its wash | 4.5:1 | 5.23:1 | pass |
| status text on page | 4.5:1 | 5.06:1 | pass |
| status text on raised card | 4.5:1 | 5.29:1 | pass |
| error text on card | 4.5:1 | 10.58:1 | pass |
| error text on page | 4.5:1 | 9.35:1 | pass |
| links on raised card | 4.5:1 | 5.56:1 | pass |
| brand text on its wash | 4.5:1 | 5.14:1 | pass |
| done cell on card | 3:1 | 6.02:1 | pass |
| label on brand fill | 4.5:1 | 6.02:1 | pass |
| brand icon on its wash | 3:1 | 5.14:1 | pass |
| "you are here" outline on gold | 3:1 | 7.69:1 | pass |
| explain panel headings | 4.5:1 | 5.14:1 | pass |
| explain panel text | 4.5:1 | 15.17:1 | pass |
| notice text | 4.5:1 | 15.68:1 | pass |
| field border on field | 3:1 | 6.35:1 | pass |
| focus ring on page | 3:1 | 5.32:1 | pass |
| focus ring on card | 3:1 | 6.02:1 | pass |
| toast text | 4.5:1 | 15.70:1 | pass |
| next step: text on faience (light) | 4.5:1 | 5.32:1 | pass |
| next step: gold label (light) | 4.5:1 | 4.87:1 | pass |
| next step: hint (light) | 4.5:1 | 4.98:1 | pass |
| next step: list numbers and caption (light) | 4.5:1 | 4.62:1 | pass |
| next step: text on faience (dark) | 4.5:1 | 10.31:1 | pass |
| next step: gold label (dark) | 4.5:1 | 9.45:1 | pass |
| next step: hint (dark) | 4.5:1 | 9.65:1 | pass |
| children tile text | 4.5:1 | 14.88:1 | pass |
| children tile secondary | 4.5:1 | 7.37:1 | pass |
| welcome hero text (dark) | 4.5:1 | 17.80:1 | pass |
| welcome hero gold numbers (dark) | 4.5:1 | 8.72:1 | pass |
| welcome hero headline accent (dark) | 3:1 | 9.07:1 | pass |
| welcome hero gold numbers (light) | 4.5:1 | 5.39:1 | pass |
| welcome hero headline accent (light) | 3:1 | 5.32:1 | pass |
| assistant launcher label | 4.5:1 | 16.63:1 | pass |
| assistant launcher mark | 3:1 | 8.15:1 | pass |
| lab key icon | 3:1 | 8.15:1 | pass |
| WhatsApp button icon | 3:1 | 4.31:1 | pass |
| WhatsApp button against page | 3:1 | 3.81:1 | pass |
| WhatsApp link icon (light) | 3:1 | 3.81:1 | pass |
| chart category 1 | 3:1 | 3.69:1 | pass |
| chart category 2 | 3:1 | 3.42:1 | pass |
| chart category 3 | 3:1 | 6.25:1 | pass |
| chart category 4 | 3:1 | 4.87:1 | pass |
| chart category 5 | 3:1 | 4.21:1 | pass |
| gold block text (sections) | 4.5:1 | 7.69:1 | pass |
| faience block text (sections) | 4.5:1 | 6.02:1 | pass |
| light faience block text (sections) | 4.5:1 | 10.44:1 | pass |
| sand block text (sections) | 4.5:1 | 12.27:1 | pass |
| faience wash block text (sections) | 4.5:1 | 13.65:1 | pass |
| inked button on a block | 4.5:1 | 17.76:1 | pass |
| people colour (avatars) on card | 3:1 | 5.02:1 | pass |

closest to the limit: next step: list numbers and caption (light) 4.62; next step: gold label (light) 4.87; next step: hint (light) 4.98; status text on page 5.06; chart category 2 3.42

colour-vision distance between semantic colours (OKLab ΔE; below 0.08 would be hard to tell apart):
  status / bad     normal 0.26  protan 0.22  deutan 0.11  tritan 0.26
  status / accent  normal 0.28  protan 0.20  deutan 0.27  tritan 0.31
  status / brand   normal 0.09  protan 0.08  deutan 0.08  tritan 0.01  advisory (icon + words always)
  bad / accent     normal 0.39  protan 0.42  deutan 0.37  tritan 0.36
  bad / brand      normal 0.24  protan 0.20  deutan 0.12  tritan 0.27
  accent / brand   normal 0.31  protan 0.24  deutan 0.31  tritan 0.31

### dark

| Pair | Needs | Ratio | |
|---|---|---|---|
| body text on page | 4.5:1 | 16.48:1 | pass |
| body text on card | 4.5:1 | 15.10:1 | pass |
| body text on raised card | 4.5:1 | 14.03:1 | pass |
| secondary text on page | 4.5:1 | 12.26:1 | pass |
| secondary text on card | 4.5:1 | 11.23:1 | pass |
| secondary text on raised card | 4.5:1 | 10.44:1 | pass |
| hints and captions on page | 4.5:1 | 7.63:1 | pass |
| hints and captions on card | 4.5:1 | 6.99:1 | pass |
| hints on raised card | 4.5:1 | 6.49:1 | pass |
| links on page | 4.5:1 | 8.47:1 | pass |
| links on card | 4.5:1 | 7.76:1 | pass |
| rail: wordmark and active text | 4.5:1 | 17.14:1 | pass |
| rail: nav item | 4.5:1 | 12.75:1 | pass |
| rail: captions | 4.5:1 | 7.93:1 | pass |
| rail: current item | 4.5:1 | 7.40:1 | pass |
| rail: gold marker | 3:1 | 8.47:1 | pass |
| primary button label | 4.5:1 | 7.69:1 | pass |
| primary button label, hover | 4.5:1 | 10.70:1 | pass |
| gold labels on card (tile labels, "you are here") | 4.5:1 | 10.39:1 | pass |
| gold labels on page | 4.5:1 | 11.34:1 | pass |
| status text on its wash | 4.5:1 | 6.62:1 | pass |
| status text on page | 4.5:1 | 9.07:1 | pass |
| status text on raised card | 4.5:1 | 7.72:1 | pass |
| error text on card | 4.5:1 | 12.02:1 | pass |
| error text on page | 4.5:1 | 13.12:1 | pass |
| links on raised card | 4.5:1 | 7.21:1 | pass |
| brand text on its wash | 4.5:1 | 6.00:1 | pass |
| done cell on card | 3:1 | 7.76:1 | pass |
| label on brand fill | 4.5:1 | 8.47:1 | pass |
| brand icon on its wash | 3:1 | 6.00:1 | pass |
| "you are here" outline on gold | 3:1 | 7.69:1 | pass |
| explain panel headings | 4.5:1 | 6.00:1 | pass |
| explain panel text | 4.5:1 | 11.67:1 | pass |
| notice text | 4.5:1 | 12.82:1 | pass |
| field border on field | 3:1 | 4.81:1 | pass |
| focus ring on page | 3:1 | 8.15:1 | pass |
| focus ring on card | 3:1 | 7.46:1 | pass |
| toast text | 4.5:1 | 16.48:1 | pass |
| next step: text on faience (light) | 4.5:1 | 5.32:1 | pass |
| next step: gold label (light) | 4.5:1 | 4.87:1 | pass |
| next step: hint (light) | 4.5:1 | 4.98:1 | pass |
| next step: list numbers and caption (light) | 4.5:1 | 4.62:1 | pass |
| next step: text on faience (dark) | 4.5:1 | 10.31:1 | pass |
| next step: gold label (dark) | 4.5:1 | 9.45:1 | pass |
| next step: hint (dark) | 4.5:1 | 9.65:1 | pass |
| children tile text | 4.5:1 | 12.29:1 | pass |
| children tile secondary | 4.5:1 | 6.32:1 | pass |
| welcome hero text (dark) | 4.5:1 | 17.80:1 | pass |
| welcome hero gold numbers (dark) | 4.5:1 | 8.72:1 | pass |
| welcome hero headline accent (dark) | 3:1 | 9.07:1 | pass |
| welcome hero gold numbers (light) | 4.5:1 | 5.39:1 | pass |
| welcome hero headline accent (light) | 3:1 | 5.32:1 | pass |
| assistant launcher label | 4.5:1 | 16.63:1 | pass |
| assistant launcher mark | 3:1 | 8.15:1 | pass |
| lab key icon | 3:1 | 8.15:1 | pass |
| WhatsApp button icon | 3:1 | 4.31:1 | pass |
| WhatsApp button against page | 3:1 | 4.37:1 | pass |
| WhatsApp link icon (light) | 3:1 | 4.37:1 | pass |
| chart category 1 | 3:1 | 5.91:1 | pass |
| chart category 2 | 3:1 | 5.87:1 | pass |
| chart category 3 | 3:1 | 5.29:1 | pass |
| chart category 4 | 3:1 | 5.19:1 | pass |
| chart category 5 | 3:1 | 5.59:1 | pass |
| gold block text (sections) | 4.5:1 | 7.69:1 | pass |
| faience block text (sections) | 4.5:1 | 6.02:1 | pass |
| light faience block text (sections) | 4.5:1 | 10.44:1 | pass |
| sand block text (sections) | 4.5:1 | 12.27:1 | pass |
| faience wash block text (sections) | 4.5:1 | 13.65:1 | pass |
| inked button on a block | 4.5:1 | 17.76:1 | pass |
| people colour (avatars) on card | 3:1 | 6.47:1 | pass |

closest to the limit: next step: list numbers and caption (light) 4.62; next step: gold label (light) 4.87; next step: hint (light) 4.98; next step: text on faience (light) 5.32; welcome hero gold numbers (light) 5.39

colour-vision distance between semantic colours (OKLab ΔE; below 0.08 would be hard to tell apart):
  status / bad     normal 0.21  protan 0.11  deutan 0.14  tritan 0.19
  status / accent  normal 0.14  protan 0.10  deutan 0.08  tritan 0.18
  status / brand   normal 0.07  protan 0.07  deutan 0.07  tritan 0.05  advisory (icon + words always)
  bad / accent     normal 0.19  protan 0.20  deutan 0.18  tritan 0.14
  bad / brand      normal 0.22  protan 0.09  deutan 0.16  tritan 0.24
  accent / brand   normal 0.19  protan 0.15  deutan 0.15  tritan 0.23

70 pairs per theme, 0 failing
