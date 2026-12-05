// Génère les bannières animées du README : une bande de points scintillants
// où se promène un serpent vert, comme en haut de djafarou.tech.
// Sortie : SVG animés en SMIL (aucun JavaScript), donc affichés par GitHub.
//
// Usage : node scripts/snake-banner.mjs
import { mkdirSync, writeFileSync } from 'node:fs';

const W = 900;            // largeur du SVG
const DOT = 3;            // taille d'un point
const STEP = 6;           // point + espace
const SNAKE_LENGTH = 22;  // nombre d'anneaux
const TICK = 0.06;        // secondes par déplacement
const BG = '#131313';
const GREEN = '#4ade80';

// Générateur pseudo-aléatoire à graine : mêmes bannières à chaque génération.
function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* Chemin du serpent : il avance vers la droite en ondulant de haut en bas,
   fait un tour complet de la largeur et revient exactement à son point de départ,
   pour que l'animation boucle sans saut. Jamais de retour en arrière, donc il ne se croise pas. */
function snakePath(cols, maxRow, startRow, random) {
  const path = [];
  let c = 0, r = startRow, rights = 0, lastV = 0, vRun = 0;
  const push = () => path.push([((c % cols) + cols) % cols, r]);
  const right = () => { c++; rights++; vRun = 0; lastV = 0; push(); };
  const vert = d => { r += d; lastV = d; vRun++; push(); };
  push();
  while (rights < cols - 6) {
    const canUp = r > 0 && lastV !== 1 && vRun < 4;
    const canDown = r < maxRow && lastV !== -1 && vRun < 4;
    const x = random();
    if (x < 0.22 && canUp) vert(-1);
    else if (x < 0.44 && canDown) vert(1);
    else right();
  }
  // retour sur la rangée de départ, puis on termine le tour
  const d = Math.sign(startRow - r);
  if (d !== 0 && lastV === -d) right();
  while (r !== startRow) vert(d);
  while (rights < cols) right();
  path.pop(); // la dernière case est la première : on ne la répète pas
  return path;
}

function banner({ height, seed, dotsFade, snakeRows, startRow, title }) {
  const random = rng(seed);
  const cols = Math.floor(W / STEP);
  const rows = Math.ceil(height / STEP);
  const path = snakePath(cols, snakeRows - 1, startRow, random);
  const N = path.length;
  const dur = (N * TICK).toFixed(2);
  const out = [];

  out.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${height}" viewBox="0 0 ${W} ${height}" role="img" aria-label="${title || 'banner'}">`);
  out.push(`<defs>
  <pattern id="dots" width="${STEP}" height="${STEP}" patternUnits="userSpaceOnUse"><rect width="${DOT}" height="${DOT}" fill="#ffffff" fill-opacity="0.13"/></pattern>
  <linearGradient id="fade" x1="0" y1="${dotsFade === 'down' ? 0 : 1}" x2="0" y2="${dotsFade === 'down' ? 1 : 0}">
    <stop offset="0" stop-color="#fff"/><stop offset="0.7" stop-color="#fff" stop-opacity="0.15"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
  </linearGradient>
  <mask id="m"><rect width="${W}" height="${height}" fill="url(#fade)"/></mask>
  <filter id="glow" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="2.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
</defs>`);
  out.push(`<rect width="${W}" height="${height}" rx="14" fill="${BG}"/>`);
  out.push(`<g mask="url(#m)">`);
  out.push(`<rect width="${W}" height="${height}" fill="url(#dots)"/>`);

  // quelques points qui scintillent
  for (let i = 0; i < 110; i++) {
    const x = Math.floor(random() * cols) * STEP;
    const y = Math.floor(random() * rows) * STEP;
    const d = (1.5 + random() * 3).toFixed(2);
    const b = (random() * 4).toFixed(2);
    out.push(`<rect x="${x}" y="${y}" width="${DOT}" height="${DOT}" fill="#fff" opacity="0"><animate attributeName="opacity" values="0;0.45;0" dur="${d}s" begin="${b}s" repeatCount="indefinite"/></rect>`);
  }

  // le serpent : chaque anneau suit le même chemin, avec un temps de retard
  const values = path.map(([pc, pr]) => `${pc * STEP} ${pr * STEP}`).join(';');
  for (let i = SNAKE_LENGTH - 1; i >= 0; i--) {
    const opacity = (1 - (i / SNAKE_LENGTH) * 0.8).toFixed(2);
    const begin = (-(N - i) * TICK).toFixed(2);
    const glow = i === 0 ? ' filter="url(#glow)"' : '';
    out.push(`<rect width="${DOT}" height="${DOT}" fill="${GREEN}" opacity="${opacity}"${glow}><animateTransform attributeName="transform" type="translate" calcMode="discrete" values="${values}" dur="${dur}s" begin="${begin}s" repeatCount="indefinite"/></rect>`);
  }
  out.push(`</g>`);

  if (title) {
    out.push(`<text x="${W / 2}" y="${height * 0.66}" text-anchor="middle" fill="#fafafa" font-family="'Segoe UI', Helvetica, Arial, sans-serif" font-size="54" font-weight="700" letter-spacing="-1.5">${title}</text>`);
  }
  out.push(`</svg>`);
  return out.join('\n');
}

mkdirSync('assets', { recursive: true });
writeFileSync('assets/header.svg', banner({ height: 200, seed: 7, dotsFade: 'down', snakeRows: 14, startRow: 4, title: 'Abdou Djafarou' }));
writeFileSync('assets/footer.svg', banner({ height: 90, seed: 21, dotsFade: 'up', snakeRows: 15, startRow: 9 }));
console.log('assets/header.svg et assets/footer.svg générés');
