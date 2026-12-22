const CELL = 11;
const GENERATION_MS = 450;
const FRAME_MS = 30;
const SEED_EVERY = 10;
const CALM_TEMPO = 0.3;
const COLORS = { green: "#3fae5f", gold: "#f0a92b", pink: "#ff5c8a", water: "#3fa9f5" };
const TINT_ALPHA = 0.45;
const TINT_FADE_MS = 1100;
const RIPPLE_SPEED = 0.15; // px per ms
const DAWN_SPEED = 0.5;
const DRIP_SPEED = 0.14;
const DRIP_LENGTH = 260;
const DRIPS = 5;
const NIGHT_LIGHT = 0.35;
const NIGHTFALL_MS = 1500;
const HEART_MS = 1300;
const HEART = [
  ".........",
  "..##.##..",
  ".#######.",
  ".#######.",
  "..#####..",
  "...###...",
  "....#....",
  ".........",
];

const canvas = document.querySelector(".life");
const ctx = canvas.getContext("2d");
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
let cols, rows, alive, shade, tint, hue, light, held, generation, last, elapsed;
let calm = false;
let tempo = 1;
let rings = [];
let drips = [];

const at = (x, y) => (y % rows) * cols + (x % cols);

function dye(i, color, amount) {
  if (amount < tint[i]) return;
  tint[i] = amount;
  hue[i] = color;
}

function step() {
  const next = new Uint8Array(alive.length);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      if (held[i] > 0) {
        next[i] = alive[i];
        continue;
      }
      let n = 0;
      let inherited = 0;
      let parent = i;
      for (const dy of [rows - 1, 0, 1]) {
        for (const dx of [cols - 1, 0, 1]) {
          const j = at(x + dx, y + dy);
          if ((dx || dy) && alive[j]) {
            n++;
            inherited += tint[j] / 3;
            if (tint[j] > tint[parent]) parent = j;
          }
        }
      }
      next[i] = +(n === 3 || (n === 2 && alive[i]));
      // Newborn cells take the average tint of their three parents.
      if (next[i] && !alive[i]) dye(i, hue[parent], inherited);
    }
  }
  alive = next;
  // A fresh random patch now and then keeps the grid from settling.
  if (++generation % SEED_EVERY === 0 && !calm) {
    const x0 = Math.floor(Math.random() * cols);
    const y0 = Math.floor(Math.random() * rows);
    for (let k = 0; k < 25; k++) {
      alive[at(x0 + (k % 5), y0 + Math.floor(k / 5))] = +(Math.random() < 0.4);
    }
  }
}

function centerOf(element) {
  const { left, top, width, height } = element.getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2 - canvas.getBoundingClientRect().top };
}

/** Sends a ring of new green cells out from the edge of an element, up to `reach` px from its center. */
export function ripple(element, reach) {
  const radius = element.getBoundingClientRect().width / 2;
  const touch = (i, strength) => {
    if (Math.random() > 0.25 + 0.3 * strength) return;
    alive[i] = 1;
    // Skip the fade-in so the ring shows on impact.
    shade[i] = 1;
    dye(i, "green", 0.3 + 0.7 * strength);
  };
  rings.push({ ...centerOf(element), radius, reach, speed: RIPPLE_SPEED, touch });
}

/** Slows the generations, pauses the random patches and dims the cells. */
export function nightfall() {
  calm = true;
}

/** Restores the tempo and sends out a wave from an element that relights the cells and gilds the living ones. */
export function dawn(element) {
  calm = false;
  tempo = 1;
  const { x, y } = centerOf(element);
  const reach = Math.hypot(Math.max(x, canvas.clientWidth - x), Math.max(y, canvas.clientHeight - y)) + CELL;
  const touch = (i, strength) => {
    light[i] = 1;
    if (alive[i]) dye(i, "gold", 0.25 + 0.5 * strength);
  };
  rings.push({ x, y, radius: 0, reach, speed: DAWN_SPEED, touch });
}

const randomColumn = (width) => Math.floor(Math.random() * (cols - width + 1));

/** Stamps a pink heart somewhere on the page. It holds its shape for a moment before the rules take over. */
export function heart() {
  const x0 = randomColumn(HEART[0].length);
  const y0 = Math.floor(rows * (0.1 + 0.75 * Math.random()));
  const stamp = HEART.flatMap((line, dy) => [...line].map((char, dx) => [at(x0 + dx, y0 + dy), char === "#"]));
  if (stamp.some(([i]) => held[i] > 0)) return;
  for (const [i, filled] of stamp) {
    alive[i] = +filled;
    held[i] = HEART_MS;
    if (filled) dye(i, "pink", 1);
  }
}

/** Lets a few drops of water run down the grid without touching the living cells. */
export function rain() {
  for (let k = 0; k < DRIPS; k++) {
    drips.push({ x: randomColumn(1), y: Math.random() * 0.7 * rows * CELL, fallen: 0 });
  }
}

function spread(dt) {
  for (const ring of rings) {
    const inner = ring.radius;
    ring.radius = Math.min(inner + ring.speed * dt, ring.reach);
    const strength = 1 - inner / ring.reach;
    for (let i = 0; i < alive.length; i++) {
      const x = ((i % cols) + 0.5) * CELL;
      const y = (Math.floor(i / cols) + 0.5) * CELL;
      const d = Math.hypot(x - ring.x, y - ring.y);
      if (d >= inner && d < ring.radius) ring.touch(i, strength);
    }
  }
  rings = rings.filter((ring) => ring.radius < ring.reach);
}

function fall(dt) {
  for (const drop of drips) {
    drop.fallen += DRIP_SPEED * dt;
    const y = Math.floor((drop.y + drop.fallen) / CELL);
    if (drop.x >= cols || y >= rows) continue;
    const i = y * cols + drop.x;
    shade[i] = 1;
    dye(i, "water", Math.max(0, 1 - drop.fallen / DRIP_LENGTH));
  }
  drips = drips.filter((drop) => drop.fallen < DRIP_LENGTH);
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const style = getComputedStyle(canvas);
  const blue = style.color;
  const strength = Number(style.getPropertyValue("--strength"));
  for (let i = 0; i < shade.length; i++) {
    if (shade[i] < 0.02) continue;
    const y = Math.floor(i / cols);
    // An exponential fade, which the eye reads as an even fade.
    const base = strength * light[i] * 2 ** (-2.5 * (1 - (y + 1) / rows));
    const paint = (color, alpha) => {
      ctx.fillStyle = color;
      ctx.globalAlpha = shade[i] * alpha;
      ctx.fillRect((i % cols) * CELL + 1, y * CELL + 1, CELL - 2, CELL - 2);
    };
    paint(blue, base * (1 - tint[i]));
    if (tint[i] > 0.01) paint(COLORS[hue[i]], TINT_ALPHA * tint[i]);
  }
}

function tick(now) {
  requestAnimationFrame(tick);
  if (now - last < FRAME_MS) return;
  const dt = Math.min(now - (last ?? now), 100);
  last = now;
  tempo += ((calm ? CALM_TEMPO : 1) - tempo) * (1 - Math.exp(-dt / 900));
  elapsed += dt * tempo;
  if (elapsed >= GENERATION_MS) {
    elapsed = 0;
    step();
  }
  spread(dt);
  fall(dt);
  // Cells fade in and out instead of blinking.
  const ease = 1 - Math.exp(-dt / 140);
  const keep = Math.exp(-dt / TINT_FADE_MS);
  const dusk = calm ? 1 - Math.exp(-dt / NIGHTFALL_MS) : 0;
  for (let i = 0; i < shade.length; i++) {
    // Drops leave a wet trail that dries with its tint.
    const target = hue[i] === "water" ? Math.max(alive[i], tint[i]) : alive[i];
    shade[i] += (target - shade[i]) * ease;
    light[i] += (NIGHT_LIGHT - light[i]) * dusk;
    if (held[i] > 0) held[i] -= dt;
    else tint[i] *= keep;
  }
  draw();
}

function reset() {
  const { clientWidth: width, clientHeight: height } = canvas;
  const newCols = Math.ceil(width / CELL);
  const newRows = Math.ceil(height / CELL);
  const ratio = devicePixelRatio;
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  ctx.scale(ratio, ratio);
  if (newCols !== cols || newRows !== rows) {
    [cols, rows, generation, elapsed] = [newCols, newRows, 0, 0];
    alive = Uint8Array.from({ length: cols * rows }, () => +(Math.random() < 0.25));
    tint = new Float32Array(cols * rows);
    hue = new Array(cols * rows).fill("green");
    light = new Float32Array(cols * rows).fill(1);
    held = new Float32Array(cols * rows);
    for (let i = 0; i < 8; i++) step();
    shade = Float32Array.from(alive);
  }
  draw();
}

reset();
new ResizeObserver(reset).observe(canvas);

if (still) {
  new MutationObserver(draw).observe(document.documentElement, { attributeFilter: ["data-theme"] });
} else {
  requestAnimationFrame(tick);
}
