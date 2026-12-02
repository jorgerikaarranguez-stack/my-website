# Step 4 — Design direction

**Owner decisions (2026-12-02): Font option A — Inter only. Palette approved as proposed** (warm near-black text `#1D1B19`, espresso sidebar/footer `#2A211C`).

Visual reference: `step4-style-tile.png` (palette, both font options, type scale, buttons, badges, listing card).

## Skills applied
- **frontend-design** — plan, then critique against the brief; one bold element (the full-photo hero) with quiet surroundings; no template chrome (no all-caps eyebrow labels, no "→" on buttons, no "A · B · C" strings, no identical-card kit); line length under 80 characters; motion used deliberately.
- **ui-ux-pro-max** — Marketplace/Directory pattern (search-first hero → listings → trust → landlord call to action); priority rules: 4.5:1 contrast, 44px touch targets, visible focus, reduced motion, labels, no sideways scroll.
- **design-taste-frontend** — plain copy (the headline names what and where with one real fact; buttons are a verb + object), real photographs instead of drawings, no captions under photos, equal left/right edges on a 12-column grid, one radius scale, one button style, hover micro-interactions (lift, photo zoom), the hero enters once, no tilt or carousels.
- **Where the owner's brief overrides a skill** (the brief always wins): Inter (design-taste-frontend avoids it); fade-in-on-scroll and staggered cards (both design skills call these generic) — built in a restrained, safe way; glass effects (owner-specified, limited to four places).

## Palette
| Name | Hex | Use | Contrast on cream |
|---|---|---|---|
| Cream | `#F7F2EA` | page background | — |
| White | `#FFFFFF` | cards, forms, tables | — |
| Ink | `#1D1B19` | main text (near-black, warm) | 15.4:1 |
| Stone | `#5A544D` | secondary text | 6.7:1 |
| Brown | `#5E3E2E` | buttons, links, prices | 8.6:1 |
| Olive | `#6D6A46` (text/icons `#4F5131`) | accents, "available" badges, Why Abodee icons | 5.0 / 7.4:1 |
| Clay | `#936538` | small highlights (featured star), decorative only | 4.5:1 |
| Espresso | `#2A211C` | footer and dashboard sidebar | cream text 14.1:1 |

Changes from today: body text moves from dark brown (`#371F17`) to warm near-black; secondary grey is darker; the dashboard sidebar moves from olive-grey (`#403F34`) to warmer espresso. Status colours unchanged (olive success, ochre `#7A5513` warning, brick `#9A3324` danger).

## Fonts
- **Option A — Inter only.** Every heading and all text in Inter.
- **Option B — Inter + Newsreader** (warm serif) for the hero headline only; all other text Inter.
Both use at most two families, loaded with `next/font` (no font files in the repo).

## Type scale (desktop / phone)
Hero 72 / 40 (weight 700, letter-spacing −0.02em) · Section heading 40 / 30 · Subheading 24 / 21 · Card title 19 / 18 (600) · Body 17 / 17 (400, line height 1.5, ~65 characters per line) · Tables and forms 15 · Labels and badges 13 (smallest anywhere).

## Spacing and shape
8px rhythm (4px for tight spots). Sections 112px apart on desktop, 72px on phones. Content width 1200px with 24px (16px phone) side margins. Card padding 20–24px, grid gaps 24px. Corners: 12px buttons and inputs, 16–20px cards and photos, pills for badges.

## Hero concept
Full-width real photo of a welcoming, affordable boarding house (daylight), about 85% of the screen tall. A dark gradient behind the text keeps white text readable. Glass navbar on top (turns solid cream once you scroll). Headline "Boarding houses and rooms for rent in Mati City", a line with a live fact from the database (e.g. "3 places with open rooms, from ₱1,800 a month"), and a large glass search bar (name/street + barangay + solid brown Search button, 52px tall). On desktop, one floating glass card shows a real featured listing. On phones, the photo sits on top and the text and search below it.

## Cards and buttons
- **Listing card:** large 4:3 photo with rounded corners, availability label on the photo (small glass pill), title, location, big brown price. Whole card is one link. Hover: lifts 4px with a soft shadow; the photo zooms 3%.
- **Buttons:** solid brown (main), brown outline (second), plain (minor). 44px tall (52px in the hero), 12px corners, shrink slightly when pressed, clear focus ring.

## Glass plan (only these four places, only over photos)
1. Navbar over the hero · 2. Hero search bar · 3. Floating featured-listing card · 4. Small labels on listing photos.
Recipe: white 15–25% opacity, 12–20px blur, 1px translucent white border, soft shadow, rounded corners; dark gradient behind it on bright photos; solid dark fallback for browsers without blur. Measured white-text contrast on glass over the scrim: about 8.9:1. Never on dashboards, tables, forms, or long lists.

## Motion plan (Motion for React)
- Hero entrance: headline fades and rises (0.5s), search bar 0.1s later, featured card 0.2s later — once.
- Sections fade and rise 12px as they scroll in (0.45s, once).
- Cards appear one after another (60ms apart, at most 6).
- Hover lift, dialog and toast transitions ~0.2s; button press 0.1s.
- Safety: content is visible even before JavaScript loads (no invisible-until-scrolled content), only movement and opacity are animated (never blur), and everything is still for visitors who choose "reduce motion".

## Empty states
Olive icon in a soft circle, one friendly sentence, one clear action button (e.g. "No published listings yet" → "List your property").
