// Generates the flat illustrations used by the FICTIONAL sample listings
// (public/sample/*.svg). Illustrations, not photos, so they can never be
// mistaken for real rooms. Run:  node scripts/generate-sample-illustrations.mjs

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const out = join(import.meta.dirname, "..", "public", "sample");
mkdirSync(out, { recursive: true });

const C = {
  birch: "#F6F0E6", oak: "#371F17", leather: "#5E3E2E", cabin: "#936538", sand: "#BDAE8F",
  river: "#5F6D6C", ever: "#6D6A46", forest: "#403F34", cream: "#FBF7F0", sky: "#E8E1D3",
  sea: "#8FA3A1", glass: "#C9D3D0", shadow: "#2B1A14",
};

const svg = (body, bg = C.sky) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900" role="img">
<rect width="1200" height="900" fill="${bg}"/>
${body}
</svg>
`;

const rect = (x, y, w, h, fill, extra = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`;
const window4 = (x, y, w, h, frame = C.leather) =>
  rect(x - 6, y - 6, w + 12, h + 12, frame) + rect(x, y, w, h, C.glass) +
  rect(x + w / 2 - 3, y, 6, h, frame) + rect(x, y + h / 2 - 3, w, 6, frame);
const palm = (x, ground) => `
  <path d="M${x} ${ground} C ${x - 10} ${ground - 160}, ${x + 20} ${ground - 260}, ${x + 6} ${ground - 330}" stroke="${C.cabin}" stroke-width="16" fill="none" stroke-linecap="round"/>
  <g fill="${C.ever}">
    <path d="M${x + 6} ${ground - 330} q -120 -10 -170 60 q 90 -40 170 -60z"/>
    <path d="M${x + 6} ${ground - 330} q 120 -20 170 50 q -90 -30 -170 -50z"/>
    <path d="M${x + 6} ${ground - 330} q -60 -90 -150 -80 q 90 20 150 80z"/>
    <path d="M${x + 6} ${ground - 330} q 70 -100 160 -70 q -100 10 -160 70z"/>
  </g>`;
const shrub = (x, y, r, fill = C.ever) =>
  `<g fill="${fill}"><circle cx="${x}" cy="${y}" r="${r}"/><circle cx="${x + r * 0.9}" cy="${y + r * 0.2}" r="${r * 0.8}"/><circle cx="${x - r * 0.9}" cy="${y + r * 0.25}" r="${r * 0.75}"/></g>`;
const sun = (x, y) => `<circle cx="${x}" cy="${y}" r="56" fill="${C.cream}" opacity="0.9"/>`;

// ---------------------------------------------------------------- facades
const casaFront = svg(`
  ${sun(980, 170)}
  ${rect(0, 650, 1200, 250, C.sand)}
  ${rect(0, 760, 1200, 140, C.sea)}
  ${rect(0, 760, 1200, 10, C.cream, 'opacity="0.6"')}
  <path d="M250 300 L600 150 L950 300 Z" fill="${C.cabin}"/>
  ${rect(290, 300, 620, 360, C.cream)}
  ${rect(290, 470, 620, 18, C.leather)}
  ${rect(290, 452, 620, 18, C.cabin)}
  ${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => rect(300 + i * 60, 400, 8, 52, C.leather)).join("")}
  ${rect(290, 396, 620, 10, C.leather)}
  ${window4(340, 320, 110, 70)}${window4(545, 320, 110, 70)}${window4(750, 320, 110, 70)}
  ${window4(340, 530, 110, 80)}${window4(750, 530, 110, 80)}
  ${rect(560, 520, 80, 140, C.leather)}${`<circle cx="625" cy="595" r="5" fill="${C.sand}"/>`}
  ${palm(170, 660)}${palm(1040, 660)}
  ${shrub(330, 650, 34)}${shrub(870, 650, 30)}
`);

const matiaoFront = svg(`
  ${sun(200, 160)}
  ${rect(0, 700, 1200, 200, C.sand)}
  ${rect(360, 140, 480, 560, C.cream)}
  ${rect(340, 120, 520, 30, C.river)}
  ${[0, 1, 2].map((row) => [0, 1, 2].map((col) => window4(400 + col * 150, 190 + row * 150, 100, 90, C.river)).join("")).join("")}
  ${[0, 1, 2].map((row) => rect(370, 300 + row * 150, 460, 8, C.sand)).join("")}
  ${rect(555, 620, 90, 80, C.river)}
  ${rect(100, 640, 260, 12, C.forest)}${rect(840, 640, 260, 12, C.forest)}
  ${[...Array(14)].map((_, i) => rect(110 + i * 18, 652, 6, 48, C.forest)).join("")}
  ${[...Array(14)].map((_, i) => rect(850 + i * 18, 652, 6, 48, C.forest)).join("")}
  ${shrub(150, 700, 40)}${shrub(1060, 700, 44)}
  ${rect(470, 700, 260, 200, C.cream, 'opacity="0.55"')}
`);

const poblacionFront = svg(`
  ${sun(1000, 150)}
  ${rect(0, 640, 1200, 260, "#A9A27A")}
  <path d="M180 360 L600 220 L1020 360 Z" fill="${C.leather}"/>
  ${rect(220, 360, 760, 290, C.cream)}
  ${[0, 1, 2].map((i) => rect(270 + i * 250, 430, 150, 220, C.birch) + rect(270 + i * 250, 430, 150, 12, C.cabin) +
    rect(300 + i * 250, 470, 90, 180, C.cabin) + `<circle cx="378" cy="560" r="5" fill="${C.cream}"/>`.replace("378", String(378 + i * 250))).join("")}
  ${shrub(160, 640, 60)}${shrub(1040, 640, 64)}${shrub(470, 660, 30, "#7E7A52")}${shrub(720, 660, 30, "#7E7A52")}
  ${[...Array(9)].map((_, i) => `<circle cx="${90 + i * 130}" cy="${780 + (i % 2) * 30}" r="10" fill="${C.cabin}"/>`).join("")}
  <path d="M560 900 Q 600 760 600 650" stroke="${C.sand}" stroke-width="70" fill="none"/>
`);

// ---------------------------------------------------------------- interiors
const floor = (y = 700, color = C.sand) => rect(0, y, 1200, 900 - y, color);
const bigWindow = (x, y, w, h, view = C.sea) =>
  rect(x - 10, y - 10, w + 20, h + 20, C.leather) + rect(x, y, w, h, C.glass) + rect(x, y + h * 0.55, w, h * 0.45, view) +
  rect(x + w / 2 - 4, y, 8, h, C.leather);

const casaRoom = svg(`
  ${floor()}
  ${bigWindow(120, 160, 300, 260)}
  <!-- bunk bed -->
  ${rect(560, 220, 20, 480, C.leather)}${rect(1000, 220, 20, 480, C.leather)}
  ${rect(580, 360, 420, 40, C.cabin)}${rect(590, 320, 400, 40, C.cream)}${rect(600, 300, 120, 30, C.birch)}
  ${rect(580, 610, 420, 40, C.cabin)}${rect(590, 570, 400, 40, C.cream)}${rect(600, 550, 120, 30, C.birch)}
  ${rect(590, 560, 400, 14, C.river, 'opacity="0.5"')}
  ${[0, 1, 2, 3, 4].map((i) => rect(1022, 260 + i * 70, 50, 10, C.leather)).join("")}
  <!-- lockers -->
  ${rect(150, 470, 260, 230, C.river)}${rect(278, 470, 4, 230, C.forest)}
  <circle cx="265" cy="590" r="6" fill="${C.cream}"/><circle cx="295" cy="590" r="6" fill="${C.cream}"/>
`, C.birch);

const casaPorch = svg(`
  ${floor(640, C.cabin)}
  ${[...Array(12)].map((_, i) => rect(i * 100, 640, 4, 260, C.leather)).join("")}
  ${rect(0, 0, 1200, 90, C.leather)}
  ${rect(100, 90, 24, 550, C.leather)}${rect(1076, 90, 24, 550, C.leather)}
  ${rect(124, 330, 952, 310, C.sea)}${rect(124, 90, 952, 240, C.sky)}${sun(900, 210)}
  ${rect(124, 520, 952, 16, C.leather)}${[...Array(16)].map((_, i) => rect(140 + i * 60, 536, 8, 104, C.leather)).join("")}
  <!-- bench -->
  ${rect(330, 600, 540, 34, C.leather)}${rect(350, 634, 20, 90, C.leather)}${rect(830, 634, 20, 90, C.leather)}
  ${rect(400, 570, 120, 34, C.river)}
  <!-- hanging lamp & plants -->
  <line x1="600" y1="90" x2="600" y2="200" stroke="${C.oak}" stroke-width="4"/>
  <path d="M560 200 h80 l-15 40 h-50z" fill="${C.cabin}"/>
  ${rect(180, 560, 70, 80, C.leather)}${shrub(215, 540, 40)}
  ${rect(950, 560, 70, 80, C.leather)}${shrub(985, 540, 40)}
`, C.birch);

const matiaoStudy = svg(`
  ${floor()}
  ${bigWindow(450, 120, 300, 240, C.ever)}
  ${[0, 1, 2].map((i) => {
    const x = 90 + i * 360;
    return rect(x, 470, 300, 22, C.cabin) + rect(x + 20, 492, 14, 210, C.leather) + rect(x + 266, 492, 14, 210, C.leather) +
      rect(x + 90, 400, 120, 70, C.forest) + rect(x + 96, 406, 108, 58, C.glass) +
      `<path d="M${x + 250} 470 v-70 l-30 -20" stroke="${C.oak}" stroke-width="6" fill="none"/>` +
      `<path d="M${x + 205} 368 h40 l-12 20 h-16z" fill="${C.cabin}"/>` +
      rect(x + 110, 560, 80, 14, C.river) + rect(x + 120, 574, 10, 128, C.river) + rect(x + 170, 574, 10, 128, C.river);
  }).join("")}
  ${rect(0, 40, 1200, 30, C.river, 'opacity="0.35"')}
`, C.cream);

const matiaoRoom = svg(`
  ${floor()}
  ${rect(800, 120, 260, 80, C.cream)}${rect(800, 185, 260, 8, C.river)}${rect(815, 140, 140, 6, C.sand)}
  ${bigWindow(140, 160, 260, 240, C.ever)}
  ${[0, 1].map((i) => {
    const x = 120 + i * 520;
    return rect(x, 560, 420, 80, C.leather) + rect(x + 10, 520, 400, 50, C.cream) + rect(x + 20, 500, 110, 34, C.birch) +
      rect(x + 150, 525, 260, 40, C.river, 'opacity="0.55"') + rect(x, 470, 20, 230, C.leather);
  }).join("")}
`, C.birch);

const poblacionRoom = svg(`
  ${floor(700, C.cabin)}
  ${bigWindow(700, 150, 360, 300, C.ever)}
  ${shrub(820, 420, 40, "#58552F")}${shrub(960, 430, 36, "#58552F")}
  ${rect(120, 560, 480, 90, C.leather)}${rect(130, 510, 460, 60, C.cream)}${rect(140, 490, 130, 36, C.birch)}
  ${rect(300, 515, 290, 50, C.ever, 'opacity="0.55"')}${rect(110, 380, 20, 320, C.leather)}
  ${rect(650, 560, 110, 140, C.leather)}
  <path d="M690 560 v-60" stroke="${C.oak}" stroke-width="6"/><path d="M670 500 h40 l-8 -40 h-24z" fill="${C.cream}"/>
  ${rect(0, 0, 1200, 40, C.sand, 'opacity="0.5"')}
`, C.birch);

const files = {
  "casa-dahican-front.svg": casaFront,
  "casa-dahican-room.svg": casaRoom,
  "casa-dahican-porch.svg": casaPorch,
  "matiao-residences-front.svg": matiaoFront,
  "matiao-residences-study.svg": matiaoStudy,
  "matiao-residences-room.svg": matiaoRoom,
  "poblacion-garden-front.svg": poblacionFront,
  "poblacion-garden-room.svg": poblacionRoom,
};

for (const [name, content] of Object.entries(files)) writeFileSync(join(out, name), content);
console.log(`Wrote ${Object.keys(files).length} illustrations to public/sample/`);
