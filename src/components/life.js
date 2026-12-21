const CELL = 11;
const GENERATION_MS = 450;
const FRAME_MS = 30;
const SEED_EVERY = 10;

const canvas = document.querySelector(".life");
const ctx = canvas.getContext("2d");
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
let cols, rows, alive, shade, generation, last, elapsed;

const at = (x, y) => (y % rows) * cols + (x % cols);

function step() {
  const next = new Uint8Array(alive.length);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      let n = 0;
      for (const dy of [rows - 1, 0, 1]) {
        for (const dx of [cols - 1, 0, 1]) {
          if (dx || dy) n += alive[at(x + dx, y + dy)];
        }
      }
      const i = y * cols + x;
      next[i] = +(n === 3 || (n === 2 && alive[i]));
    }
  }
  alive = next;
  // A fresh random patch now and then keeps the grid from settling.
  if (++generation % SEED_EVERY === 0) {
    const x0 = Math.floor(Math.random() * cols);
    const y0 = Math.floor(Math.random() * rows);
    for (let k = 0; k < 25; k++) {
      alive[at(x0 + (k % 5), y0 + Math.floor(k / 5))] = +(Math.random() < 0.4);
    }
  }
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = getComputedStyle(canvas).color;
  for (let i = 0; i < shade.length; i++) {
    if (shade[i] < 0.02) continue;
    const y = Math.floor(i / cols);
    // Halves every third of the screen, which the eye reads as an even fade.
    ctx.globalAlpha = shade[i] * 2 ** (-3 * (1 - (y + 1) / rows));
    ctx.fillRect((i % cols) * CELL + 1, y * CELL + 1, CELL - 2, CELL - 2);
  }
}

function tick(now) {
  requestAnimationFrame(tick);
  if (now - last < FRAME_MS) return;
  const dt = Math.min(now - (last ?? now), 100);
  last = now;
  elapsed += dt;
  if (elapsed >= GENERATION_MS) {
    elapsed = 0;
    step();
  }
  // Cells fade in and out instead of blinking.
  const ease = 1 - Math.exp(-dt / 140);
  for (let i = 0; i < shade.length; i++) shade[i] += (alive[i] - shade[i]) * ease;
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
