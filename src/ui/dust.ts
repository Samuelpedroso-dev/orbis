/** Fine ink dust that rides the orbital guides behind the hero glyph. Canvas, no gradients, no glow. */
interface Dot { r: number; a: number; w: number; s: number; ph: number; tw: number; warm: boolean; drift: number }

export function initDust(canvas: HTMLCanvasElement, art: HTMLElement, reduced: boolean) {
  const ctx = canvas.getContext("2d")!;
  let W = 0, H = 0, dpr = 1, running = true, px = 0, py = 0, tx = 0, ty = 0;
  const rings = [0.358, 0.396, 0.292, 0.43, 0.46];
  // a small fixed pseudo random so the dust is the same on every load
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const dots: Dot[] = [];
  for (let i = 0; i < 520; i++) {
    const ring = rings[Math.floor(rnd() * rings.length)];
    const spread = rnd() < 0.7 ? (rnd() - 0.5) * 0.018 : (rnd() - 0.5) * 0.12;
    dots.push({ r: ring + spread, a: rnd() * Math.PI * 2, w: (0.6 + rnd() * 0.9) * 0.0016 * (ring < 0.3 ? 1.3 : 1), s: 0.4 + rnd() * 1.1, ph: rnd() * 6.28, tw: 0.3 + rnd() * 0.9, warm: rnd() < 0.05, drift: (rnd() - 0.5) * 0.00003 });
  }
  const size = () => {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  };
  size(); addEventListener("resize", size);
  const frame = (t: number) => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const hb = canvas.getBoundingClientRect(), ab = art.getBoundingClientRect();
    const cx = ab.left - hb.left + ab.width / 2 + px, cy = ab.top - hb.top + ab.height / 2 + py, R = ab.width;
    px += (tx - px) * 0.04; py += (ty - py) * 0.04;
    for (const d of dots) {
      if (!reduced) { d.a += d.w; d.r += d.drift; }
      const x = cx + Math.cos(d.a) * d.r * R, y = cy + Math.sin(d.a) * d.r * R;
      const alpha = 0.16 + 0.5 * (0.5 + 0.5 * Math.sin(t * 0.0006 * d.tw + d.ph));
      ctx.fillStyle = d.warm ? `rgba(178,90,66,${alpha + 0.2})` : `rgba(23,23,26,${alpha * 0.8})`;
      ctx.beginPath(); ctx.arc(x, y, d.s, 0, 6.2832); ctx.fill();
    }
    if (!reduced && running) requestAnimationFrame(frame);
  };
  if (reduced) { frame(0); return; }
  new IntersectionObserver(([e]) => { const on = e.isIntersecting; if (on && !running) { running = true; requestAnimationFrame(frame); } running = on; }).observe(canvas);
  canvas.parentElement!.addEventListener("pointermove", (e) => { tx = (e.clientX / innerWidth - 0.5) * -8; ty = (e.clientY / innerHeight - 0.5) * -8; });
  requestAnimationFrame(frame);
}
