/**
 * Deterministic SVG renderer. Same layout in, same SVG string out.
 * Pure string building, so it runs in the browser, in workers and in tests.
 */
import { fnv1a, mix, rng, type Rng } from "./random";
import { cellsOf, slotAngle, slotRadius, COLS, MARK_RADIUS, FIDUCIAL_R, FIDUCIAL_DA, FIDUCIAL_AT } from "./marks";
import { SECTOR_STEP, type GNode, type Layout, type Strand } from "./grammar";

export interface RenderOptions {
  /** paint a flat near black plate behind the ink (used by exports) */
  background?: boolean;
  /** subtle displacement filter on the ink edge (off for small thumbnails) */
  texture?: boolean;
  /** draw the role labels next to the nodes */
  labels?: boolean;
  /** draw the margin code that lets a reader recover the meaning from the picture (default on) */
  marks?: boolean;
  /** unique prefix for ids inside the svg */
  id?: string;
  /** encoded payload stored in the svg metadata */
  meta?: string;
}

type P = [number, number];
const C = 500;
/** The ink is near black, drawn on warm paper. SHEEN is the pale cut that engraves the ink. */
const INK = "#15151a", LIGHT = "#2a2a2e", SHEEN = "#ECE8DF", COPPER = "#B25A42";
const f = (n: number) => (Math.round(n * 10) / 10).toString();
const at = (a: number, r: number): P => [C + Math.cos(a) * r, C + Math.sin(a) * r];

function smooth(pts: P[], closed: boolean): string {
  const n = pts.length;
  if (n < 2) return "";
  const g = (i: number) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2);
    const c1: P = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: P = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d + (closed ? "Z" : "");
}

/** A filled band around a centre line, with a width per point. */
function band(center: P[], widths: number[], closed: boolean, jitter: Rng | null, jit = 0): string {
  const n = center.length, L: P[] = [], R: P[] = [];
  for (let i = 0; i < n; i++) {
    const a = center[closed ? (i - 1 + n) % n : Math.max(0, i - 1)], b = center[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
    let nx = -(b[1] - a[1]), ny = b[0] - a[0];
    const len = Math.hypot(nx, ny) || 1; nx /= len; ny /= len;
    const w = widths[i] / 2, j1 = jitter ? (jitter() - 0.5) * jit : 0, j2 = jitter ? (jitter() - 0.5) * jit : 0;
    L.push([center[i][0] + nx * (w + j1), center[i][1] + ny * (w + j1)]);
    R.push([center[i][0] - nx * (w + j2), center[i][1] - ny * (w + j2)]);
  }
  if (closed) return smooth(L, true) + smooth(R.reverse(), true);
  return smooth([...L, ...R.reverse()], true);
}

/** Periodic smooth noise around the circle, from -1 to 1. */
function ringNoise(r: Rng) {
  const parts = [1, 2, 3, 5, 7].map((k) => ({ k: k + r.int(0, 2), ph: r.range(0, 7), amp: r.range(0.3, 1) / k }));
  const total = parts.reduce((s, p) => s + p.amp, 0);
  return (a: number) => parts.reduce((s, p) => s + p.amp * Math.sin(a * p.k + p.ph), 0) / total;
}
const angDist = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

/** Arcs of a strand, leaving out the question gap and the negation cut. */
function arcs(L: Layout, s: Strand, nodes: GNode[]): [number, number][] {
  const holes: { at: number; size: number }[] = [];
  if (L.open && s.kind === "root") holes.push({ at: L.open.at, size: L.open.size * 1.4 });
  if (s.negated) { const pred = nodes.find((n) => n.strand === s.id && n.role === "predicate"); if (pred) holes.push({ at: pred.angle + Math.PI * 0.82, size: 0.16 }); }
  if (!holes.length) return [[0, Math.PI * 2]];
  holes.sort((a, b) => ((a.at % 6.2832) + 6.2832) % 6.2832 - (((b.at % 6.2832) + 6.2832) % 6.2832));
  const out: [number, number][] = [];
  for (let i = 0; i < holes.length; i++) {
    const h = holes[i], nx = holes[(i + 1) % holes.length];
    let from = h.at + h.size / 2, to = nx.at - nx.size / 2;
    while (to <= from) to += Math.PI * 2;
    out.push([from, to]);
  }
  return out;
}

/** A tapered ink tendril that leaves the ring along an angle. */
function tendril(base: P, dir: number, len: number, w0: number, r: Rng, curl: number, sign = 0) {
  const pts: P[] = [], ws: number[] = [], steps = Math.max(6, Math.round(len / 7));
  const bend = (sign ? sign * r.range(0.55, 1) : r.range(-1, 1)) * curl;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, a = dir + bend * t * t;
    const prev = pts[i - 1] || base;
    pts.push(i === 0 ? base : [prev[0] + Math.cos(a) * (len / steps), prev[1] + Math.sin(a) * (len / steps)]);
    ws.push(Math.max(0.6, w0 * Math.pow(1 - t, 1.25) + (t > 0.85 ? 0 : 0.4)));
  }
  return { d: band(pts, ws, false, r, w0 * 0.12), tip: pts[pts.length - 1], mid: pts[Math.floor(steps * 0.6)], pts };
}

function blob(c: P, rx: number, ry: number, rot: number, r: Rng): string {
  const pts: P[] = [], n = 14;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, k = 1 + r.range(-0.28, 0.28);
    const x = Math.cos(a) * rx * k, y = Math.sin(a) * ry * k;
    pts.push([c[0] + x * Math.cos(rot) - y * Math.sin(rot), c[1] + x * Math.sin(rot) + y * Math.cos(rot)]);
  }
  return smooth(pts, true);
}
const circle = (c: P, rad: number, fill = INK, extra = "") => `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(rad)}" fill="${fill}"${extra}/>`;

interface Style { base: number; vary: number; bump: number; tendrils: number; splatter: number; strands: number; light: number; geo: "none" | "graph" | "clock"; open: number }
const STYLES: Record<Layout["mode"], Style> = {
  ORBIS: { base: 20, vary: 0.75, bump: 58, tendrils: 0.95, splatter: 2.6, strands: 4, light: 1.2, geo: "none", open: 0 },
  NEXUS: { base: 9, vary: 0.45, bump: 22, tendrils: 0.45, splatter: 0.35, strands: 1, light: 0.6, geo: "graph", open: 0 },
  AETHER: { base: 10, vary: 0.95, bump: 20, tendrils: 0.55, splatter: 0.25, strands: 2, light: 1.4, geo: "none", open: 0.55 },
  CHRONOS: { base: 12, vary: 0.5, bump: 30, tendrils: 0.6, splatter: 0.4, strands: 0, light: 0.7, geo: "clock", open: 0 },
};

export function render(L: Layout, opt: RenderOptions = {}): string {
  const id = opt.id ?? "g" + (L.seed >>> 0).toString(36);
  const st = STYLES[L.mode];
  const r = rng(mix(L.seed, fnv1a("ink" + L.mode)));
  const ink: string[] = [], light: string[] = [], geo: string[] = [], labels: string[] = [];
  const nodePos = L.nodes.map((n) => at(n.angle, L.strands[n.strand].r));

  /* ---- strands ---- */
  L.strands.forEach((s, si) => {
    const noise = ringNoise(rng(mix(L.seed, si + 11))), wob = ringNoise(rng(mix(L.seed, si + 77)));
    const mine = L.nodes.filter((n) => n.strand === s.id);
    const scale = s.kind === "nested" ? 0.62 : s.kind === "root" ? 1 : 0.55;
    const width = (a: number) => {
      let w = st.base * scale * (1 + st.vary * noise(a));
      for (const n of mine) w += st.bump * scale * n.weight * Math.exp(-((angDist(a, n.angle) / (0.11 + 0.05 * n.weight)) ** 2));
      return Math.max(1.2, w);
    };
    let segs = arcs(L, s, L.nodes);
    // AETHER leaves the root as one open calligraphic stroke
    if (L.mode === "AETHER" && s.kind === "root") segs = segs.map(([a, b]) => [a + st.open * 0.5, b - st.open * 0.5] as [number, number]).filter(([a, b]) => b > a);
    for (const [a0, a1] of segs) {
      const full = a1 - a0 >= Math.PI * 2 - 1e-6;
      const steps = Math.max(24, Math.round((a1 - a0) * 70));
      const pts: P[] = [], ws: number[] = [];
      for (let i = 0; i < (full ? steps : steps + 1); i++) {
        const a = a0 + ((a1 - a0) * i) / steps, rr = s.r + wob(a) * (L.mode === "CHRONOS" ? 1.5 : 7) * scale;
        pts.push(at(a, rr));
        const taper = full ? 1 : Math.min(1, Math.min(i, steps - i) / (steps * 0.08 + 1));
        ws.push(width(a) * (0.25 + 0.75 * Math.pow(taper, 0.7)));
      }
      ink.push(`<path d="${band(pts, ws, full, r, L.mode === "ORBIS" ? 2.4 : 1)}" fill-rule="evenodd"/>`);
      // rim light along the outer edge, the sheen of wet ink
      const arcs2 = Math.round(2 * st.light + r.int(0, 1));
      for (let k = 0; k < arcs2; k++) {
        const la = a0 + r.range(0, Math.max(0.01, a1 - a0 - 0.9)), lb = la + r.range(0.35, 1.1);
        const lp: P[] = [];
        for (let t = 0; t <= 16; t++) { const a = la + ((lb - la) * t) / 16; lp.push(at(a, s.r + wob(a) * 7 * scale + width(a) / 2 + 1.5)); }
        light.push(`<path d="${smooth(lp, false)}" stroke="${SHEEN}" stroke-opacity="${f(r.range(0.35, 0.7))}" stroke-width="${f(r.range(0.8, 1.8))}" fill="none" stroke-linecap="round"/>`);
      }
    }
    // ink pools and splashes scattered along the strand
    const pools = L.mode === "ORBIS" ? (s.kind === "root" ? 9 : 4) : L.mode === "CHRONOS" ? 3 : 2;
    for (let k = 0; k < pools; k++) {
      const a = r.range(0, Math.PI * 2);
      if (segs.every(([x0, x1]) => !((a >= x0 && a <= x1) || (a + Math.PI * 2 >= x0 && a + Math.PI * 2 <= x1)))) continue;
      const p = at(a, s.r + wob(a) * 7 * scale + r.range(-4, 4));
      ink.push(`<path d="${blob(p, r.range(14, 30) * scale, r.range(7, 14) * scale, a + Math.PI / 2, r)}"/>`);
      const spikes = r.int(1, 4);
      for (let q = 0; q < spikes; q++) {
        const t = tendril(p, a + (r() < 0.5 ? 0 : Math.PI) + r.range(-0.7, 0.7), r.range(18, 60) * scale, r.range(3, 8) * scale, r, 1);
        ink.push(`<path d="${t.d}"/>`); if (r() < 0.6) ink.push(circle(t.tip, r.range(1.5, 4.5) * scale));
      }
    }
    // secondary ink trails next to the strand
    for (let k = 0; k < (s.kind === "root" ? st.strands : 0); k++) {
      const a = r.range(0, Math.PI * 2), len = r.range(0.6, 1.7), off = r.sign() * r.range(9, 18), pts: P[] = [], ws: number[] = [];
      for (let t = 0; t <= 30; t++) { const aa = a + (len * t) / 30; pts.push(at(aa, s.r + off + wob(aa) * 6)); ws.push(Math.max(0.6, r.range(3, 8) * Math.sin(Math.PI * (t / 30)))); }
      ink.push(`<path d="${band(pts, ws, false, null)}"/>`);
    }
  });

  /* ---- nodes ---- */
  L.nodes.forEach((n, i) => {
    const s = L.strands[n.strand], p = nodePos[i], nr = rng(mix(L.seed, fnv1a(n.lemma) + i * 7919));
    const scale = s.kind === "nested" ? 0.62 : s.kind === "root" ? 1 : 0.6;
    const out = n.angle, inward = n.angle + Math.PI;
    if (n.role === "modifier") {
      // satellite droplet beside its head, one per modifier
      const q = at(n.angle, s.r + nr.sign() * nr.range(14, 26) * scale);
      ink.push(circle(q, nr.range(3.5, 6.5) * scale));
      if (st.tendrils > 0.5) ink.push(`<path d="${tendril(p, out + nr.range(-0.4, 0.4) + (nr() < 0.5 ? Math.PI : 0), nr.range(16, 30) * scale, 4 * scale, nr, 0.6).d}"/>`);
      return;
    }
    const code = n.code, big = (n.role === "predicate" ? 1 : n.role === "relation" ? 0.55 : 0.8) * (L.mode === "ORBIS" ? 1.35 : 1);
    // nucleus shape comes from the species, a spelled word gets a small plain nucleus and a hollow mark
    const nk = code ? [[1, 1], [1.45, 0.62], [1.1, 1.3], [0.8, 0.8]][code.nucleus] : [0.6, 0.6];
    ink.push(`<path d="${blob(p, (18 + 16 * big) * scale * (L.mode === "ORBIS" ? 1.1 : 0.6) * nk[0], (10 + 9 * big) * scale * nk[1], n.angle + Math.PI / 2, nr)}"/>`);
    if (!code) ink.push(`<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${f(11 * scale)}" fill="none" stroke="${INK}" stroke-width="1.6"/>`);
    const count = code ? Math.max(1, Math.round(code.tendrils * (n.role === "relation" ? 0.75 : 1))) : 1;
    const lenK = code ? 0.6 + 0.2 * Math.round((code.length - 0.7) / 0.1) : 0.6;
    const dirs: number[] = n.role === "agent" ? [out] : n.role === "patient" ? [inward] : n.role === "predicate" ? [out, inward] : [out];
    dirs.forEach((dir, di) => {
      for (let k = 0; k < count; k++) {
        const spread = (k - (count - 1) / 2) * 0.32;
        const len = (n.role === "predicate" && di === 0 && k === Math.floor(count / 2) ? 1.3 : 1) * 85 * lenK * big * scale * (L.mode === "AETHER" ? 1.25 : 1);
        const t = tendril([p[0] + Math.cos(dir) * 4, p[1] + Math.sin(dir) * 4], dir + spread, len, 13 * big * scale * (L.mode === "AETHER" ? 0.5 : 1), nr, L.mode === "AETHER" ? 1.4 : 1.1, code ? code.curl : 1);
        ink.push(`<path d="${t.d}"/>`);
        if (!code) continue;
        const tip = t.tip, back = t.pts[t.pts.length - 2] || t.mid, ta = Math.atan2(tip[1] - back[1], tip[0] - back[0]);
        // tip form, one of five, from the genus
        if (code.tip === 1) ink.push(circle(tip, 6 * big * scale));
        if (code.tip === 2) for (const sd of [-1, 1]) { const b2 = tendril(tip, ta + sd * 0.7, 26 * big * scale, 3.4 * scale, nr, 0.3, sd); ink.push(`<path d="${b2.d}"/>`); }
        if (code.tip === 3) { const b2 = tendril(tip, ta + 1.1, 30 * big * scale, 4 * scale, nr, 2.4, 1); ink.push(`<path d="${b2.d}"/>`); }
        if (code.tip === 4) { ink.push(circle(tip, 5 * big * scale)); ink.push(circle([tip[0] + Math.cos(ta) * 15 * scale, tip[1] + Math.sin(ta) * 15 * scale], 3.2 * big * scale)); }
        // spurs, count from the difference, side from the difference
        for (let q = 0; q < code.spurs; q++) {
          const at0 = t.pts[Math.max(1, Math.floor(t.pts.length * (0.3 + 0.5 * (q + 1) / (code.spurs + 1))))];
          const sp = tendril(at0, ta + code.spurSide * 1.05, 20 * big * scale, 3 * scale, nr, 0.3, code.spurSide);
          ink.push(`<path d="${sp.d}"/>`);
        }
        if (nr() < 0.5) light.push(`<path d="${smooth(t.pts.slice(0, Math.ceil(t.pts.length * 0.7)), false)}" stroke="${SHEEN}" stroke-opacity=".4" stroke-width=".9" fill="none" transform="translate(${f(nr.range(-1.5, 1.5))} ${f(nr.range(-1.5, 1.5))})"/>`);
      }
    });
    if (opt.labels) {
      const q = at(n.angle, s.r + (n.role === "patient" ? -70 : 92) * scale);
      labels.push(`<text x="${f(q[0])}" y="${f(q[1])}" text-anchor="middle" font-family="Montserrat,Arial,sans-serif" font-size="13" letter-spacing="2" fill="${LIGHT}" stroke="#ECE8DF" stroke-width="3.5" stroke-opacity=".7" paint-order="stroke">${esc(n.lemma.toUpperCase())}</text>`);
    }
  });

  /* ---- sector guides, drawn with the labels ---- */
  if (opt.labels) {
    for (let k = 0; k < 12; k++) {
      const a0 = L.rotation + (k - 0.5) * SECTOR_STEP, p1 = at(a0, 150), p2 = at(a0, 470), q = at(L.rotation + k * SECTOR_STEP, 488);
      geo.push(`<path d="M${f(p1[0])} ${f(p1[1])}L${f(p2[0])} ${f(p2[1])}" stroke="${LIGHT}" stroke-opacity=".22" stroke-width=".8" stroke-dasharray="2 6"/>`);
      labels.push(`<text x="${f(q[0])}" y="${f(q[1] + 4)}" text-anchor="middle" font-family="Montserrat,Arial,sans-serif" font-size="11" letter-spacing="1" fill="${COPPER}" fill-opacity=".85">${k + 1}</text>`);
    }
  }

  /* ---- chords: filaments that tie roles across the interior ---- */
  L.chords.forEach(([a, b], k) => {
    const pa = nodePos[a], pb = nodePos[b], cr = rng(mix(L.seed, 9000 + k));
    const mid: P = [(pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2], pull = cr.range(0.25, 0.55);
    const ctrl: P = [mid[0] + (C - mid[0]) * pull, mid[1] + (C - mid[1]) * pull];
    if (L.mode === "NEXUS") {
      geo.push(`<path d="M${f(pa[0])} ${f(pa[1])}L${f(pb[0])} ${f(pb[1])}" stroke="${LIGHT}" stroke-opacity=".45" stroke-width="1"/>`);
    } else {
      const d = `M${f(pa[0])} ${f(pa[1])}Q${f(ctrl[0])} ${f(ctrl[1])} ${f(pb[0])} ${f(pb[1])}`;
      ink.push(`<path d="${d}" stroke="${INK}" stroke-width="${f(cr.range(0.8, 1.8))}" fill="none" stroke-opacity=".6"/>`);
      light.push(`<path d="${d}" stroke="${SHEEN}" stroke-width=".6" fill="none" stroke-opacity=".4" transform="translate(1 -1)"/>`);
    }
  });

  /* ---- splatter ---- */
  const nSpl = Math.round(46 * st.splatter);
  for (let k = 0; k < nSpl; k++) {
    const n = L.nodes.length ? L.nodes[r.int(0, L.nodes.length - 1)] : null;
    const base = n && r() < 0.7 ? n.angle + r.range(-0.3, 0.3) : r.range(0, Math.PI * 2);
    const s = n ? L.strands[n.strand] : L.strands[0];
    ink.push(circle(at(base, s.r + r.sign() * r.range(8, 90) * r() * r()), r.range(0.8, 4.2) * (r() < 0.12 ? 1.8 : 1)));
  }

  /* ---- tense mark in the centre ---- */
  if (L.tense === "past") ink.push(circle([C, C], 11));
  if (L.tense === "future") ink.push(`<circle cx="${C}" cy="${C}" r="19" fill="none" stroke="${INK}" stroke-width="6"/>`);

  /* ---- mode geometry ---- */
  if (st.geo === "graph") {
    L.nodes.forEach((n, i) => {
      if (n.role === "modifier") return;
      const p = nodePos[i];
      geo.push(`<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${n.role === "predicate" ? 7 : 5}" fill="${n.role === "predicate" ? COPPER : LIGHT}"/>`);
      geo.push(`<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${n.role === "predicate" ? 15 : 11}" fill="none" stroke="${LIGHT}" stroke-opacity=".5" stroke-width=".8"/>`);
    });
    for (let i = 0; i < L.nodes.length; i++) for (let j = i + 1; j < L.nodes.length; j++) {
      if (L.nodes[i].strand !== L.nodes[j].strand || L.nodes[i].role === "modifier" || L.nodes[j].role === "modifier") continue;
      geo.push(`<path d="M${f(nodePos[i][0])} ${f(nodePos[i][1])}L${f(nodePos[j][0])} ${f(nodePos[j][1])}" stroke="${LIGHT}" stroke-opacity=".16" stroke-width=".7"/>`);
    }
  }
  if (st.geo === "clock") {
    const rings = { past: 0, present: 1, future: 2 } as const;
    [-34, 0, 34].forEach((off, k) => {
      const rr = L.strands[0].r + off, on = rings[L.tense] === k;
      geo.push(`<circle cx="${C}" cy="${C}" r="${rr}" fill="none" stroke="${on ? COPPER : LIGHT}" stroke-opacity="${on ? 0.8 : 0.28}" stroke-width="${on ? 1.6 : 0.8}" stroke-dasharray="${on ? "none" : "2 9"}"/>`);
    });
    for (let k = 0; k < 60; k++) {
      const a = (k / 60) * Math.PI * 2, long = k % 5 === 0;
      const p1 = at(a, L.strands[0].r + 48), p2 = at(a, L.strands[0].r + (long ? 64 : 55));
      geo.push(`<path d="M${f(p1[0])} ${f(p1[1])}L${f(p2[0])} ${f(p2[1])}" stroke="${LIGHT}" stroke-opacity="${long ? 0.55 : 0.25}" stroke-width="1"/>`);
    }
  }

  /* ---- margin code ---- */
  const marks: string[] = [];
  if (opt.marks !== false) {
    for (const c of cellsOf(L)) c.bits.forEach((b, i) => {
      if (!b) return;
      const col = i % COLS, row = Math.floor(i / COLS), p = at(slotAngle(L.rotation, c.sector, col), slotRadius(c.strand, c.cell, row));
      marks.push(circle(p, MARK_RADIUS));
    });
    for (const d of [-1, 0, 1]) marks.push(circle(at(L.rotation + FIDUCIAL_AT + d * FIDUCIAL_DA, FIDUCIAL_R), MARK_RADIUS + 0.6));
  }

  const defs = `<defs>
${opt.texture === false ? "" : `<filter id="${id}-ink" color-interpolation-filters="sRGB" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="2" seed="${L.seed % 997}"/><feDisplacementMap in="SourceGraphic" scale="5"/></filter>`}
</defs>`;
  const bg = opt.background ? `<rect width="1000" height="1000" fill="#ECE8DF"/>` : "";
  const meta = opt.meta ? `<metadata><orbis xmlns="https://orbis.local/schema">${esc(opt.meta)}</orbis></metadata>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" data-mode="${L.mode}" data-seed="${L.seed >>> 0}">${meta}${defs}${bg}`
    + `<g class="o-ink" fill="${INK}"${opt.texture === false ? "" : ` filter="url(#${id}-ink)"`}>${ink.join("")}</g>`
    + `<g class="o-marks" fill="${INK}">${marks.join("")}</g><g class="o-light">${light.join("")}</g><g class="o-geo">${geo.join("")}</g><g class="o-labels">${labels.join("")}</g></svg>`;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" }[c]!));
