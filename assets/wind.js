// The hero: a field of grass in the wind. The studio's name is the void where nothing grows.
(() => {
  const field = document.querySelector(".field");
  const canvas = field.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const COLORS = ["#3a1b3d", "#6b2f55", "#a8433f", "#d9772b"];
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const wind = { x: -999, y: -999, vx: 0 };
  let blades = [], W = 0, H = 0, frame = 0, visible = true;

  // Draw the name offscreen and return a test for "is this point inside a letter?"
  function nameMask() {
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const m = c.getContext("2d", { willReadFrequently: true });
    const lines = H > W * 0.9 ? ["Vayu", "Void"] : ["VayuVoid"];
    const font = s => `700 ${s}px "Baloo 2", sans-serif`;
    m.font = font(100);
    if ("letterSpacing" in m) m.letterSpacing = "3px";
    const widest = Math.max(...lines.map(l => m.measureText(l).width));
    const size = Math.min(100 * W * 0.88 / widest, H * 0.95 / lines.length);
    m.font = font(size);
    if ("letterSpacing" in m) m.letterSpacing = size * 0.03 + "px";
    m.textAlign = "center";
    lines.forEach((l, i) => {
      const y = H / 2 + size * 0.24 + (i - (lines.length - 1) / 2) * size * 0.92;
      m.fillText(l, W / 2, y);
    });
    const px = m.getImageData(0, 0, W, H).data;
    return (x, y) => x >= 0 && y >= 0 && x < W && y < H && px[((y | 0) * W + (x | 0)) * 4 + 3] > 100;
  }

  function plant() {
    W = field.clientWidth; H = field.clientHeight;
    if (!W || !H) return;
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const inName = nameMask();
    const gap = Math.max(5.5, Math.sqrt(W * H / 12000));
    blades = COLORS.map(() => []);
    for (let y = -gap; y < H + gap * 3; y += gap) {
      for (let x = -gap; x < W + gap; x += gap) {
        const bx = x + (Math.random() - 0.5) * gap * 1.3;
        const by = y + (Math.random() - 0.5) * gap * 1.3;
        if (inName(bx, by)) continue;
        // Blades whose tips would cover a letter grow short, so its edge stays readable.
        let len = gap * (1.7 + Math.random() * 1.1);
        while (len > 3 && (inName(bx, by - len) || inName(bx + len * 0.7, by - len * 0.7))) len *= 0.7;
        // Short blades border the name: keep them darkest for contrast.
        const r = len < gap * 1.6 ? 0 : Math.random();
        blades[r < 0.5 ? 0 : r < 0.75 ? 1 : r < 0.92 ? 2 : 3].push({ x: bx, y: by, len, push: 0 });
      }
    }
    draw(0);
    field.classList.add("drawn");
  }

  function draw(t) {
    ctx.clearRect(0, 0, W, H);
    ctx.lineCap = "round";
    ctx.lineWidth = W < 600 ? 1.9 : 2.5;
    const reach = Math.max(90, W * 0.1);
    blades.forEach((group, i) => {
      ctx.strokeStyle = COLORS[i];
      ctx.beginPath();
      for (const b of group) {
        const gust = Math.sin(b.x * 0.006 - t * 1.1 + Math.sin(b.y * 0.008 + t * 0.3) * 1.6);
        const flutter = Math.sin(b.x * 0.05 + b.y * 0.04 - t * 4) * 0.08;
        const dx = b.x - wind.x, dy = b.y - wind.y, d2 = dx * dx + dy * dy;
        if (d2 < reach * reach) b.push += wind.vx * (1 - Math.sqrt(d2) / reach) * 0.012;
        b.push = Math.max(-1.6, Math.min(1.6, b.push * 0.95));
        const a = Math.max(-1.5, Math.min(1.5, 0.45 + gust * 0.4 + flutter + b.push));
        ctx.moveTo(b.x, b.y);
        ctx.quadraticCurveTo(b.x, b.y - b.len * 0.5, b.x + Math.sin(a) * b.len, b.y - Math.cos(a) * b.len);
      }
      ctx.stroke();
    });
    wind.vx *= 0.85;
  }

  function loop(ms) { draw(ms / 1000); frame = requestAnimationFrame(loop); }
  function update() {
    cancelAnimationFrame(frame);
    if (visible && !still.matches) frame = requestAnimationFrame(loop);
  }

  field.addEventListener("pointermove", e => {
    const r = field.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (wind.x > -999) wind.vx = Math.max(-40, Math.min(40, wind.vx + x - wind.x));
    wind.x = x; wind.y = y;
  });
  field.addEventListener("pointerleave", () => { wind.x = wind.y = -999; wind.vx = 0; });
  still.addEventListener("change", update);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; update(); }).observe(field);

  const font = document.fonts ? document.fonts.load('700 100px "Baloo 2"', "VayuVoid") : Promise.resolve();
  font.catch(() => {}).then(() => {
    let timer;
    new ResizeObserver(() => {
      if (field.clientWidth === W && field.clientHeight === H) return;
      clearTimeout(timer);
      timer = setTimeout(plant, W ? 150 : 0);
    }).observe(field);
  });
})();
