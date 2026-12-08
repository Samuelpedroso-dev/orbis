/**
 * Reads a glyph from a picture. It finds the fiducial that marks the crown, then samples the margin code
 * cell by cell. It needs no ORB1 code and no metadata, only the picture of a glyph centred in a square,
 * dark ink on a light ground. It recovers the concept of each word, its sector, the tense, the negation,
 * the question and the way the strands connect. It does not recover the exact wording or the seed.
 */
import { SECTOR_STEP, SECTORS } from "./grammar";
import { BANDS, COLS, FIDUCIAL_AT, FIDUCIAL_DA, FIDUCIAL_R, ROW_STEP, parseConcept, parseHeader, slotAngle, slotRadius, TENSES, type Header } from "./marks";
import { conceptByPath, differenceName, genusName, wordFor } from "./ontology";
import type { Lang } from "./semantic";

export interface ReadItem { strand: number; sector: number; sectorName: string; cell: number; path: string | null; spelled: boolean; word: string | null; genus: string | null; difference: string | null }
export interface Reading { rotation: number; header: Header | null; items: ReadItem[]; ok: boolean; reason?: string }

/** `gray` is size by size luminance, 0 to 255. The glyph fills the square as in the 1000 unit viewBox. */
export function readRaster(gray: ArrayLike<number>, size: number, lang: Lang = "en"): Reading {
  let lo = 255, hi = 0;
  for (let i = 0; i < gray.length; i += 7) { if (gray[i] < lo) lo = gray[i]; if (gray[i] > hi) hi = gray[i]; }
  if (hi - lo < 60) return { rotation: 0, header: null, items: [], ok: false, reason: "The picture has too little contrast." };
  const cut = (lo + hi) / 2, k = size / 1000;
  const dark = (x: number, y: number) => {
    const px = Math.round(x * k), py = Math.round(y * k);
    return px >= 0 && py >= 0 && px < size && py < size && gray[py * size + px] < cut ? 1 : 0;
  };
  const disc = (a: number, r: number, rad = 2.6) => {
    const cx = 500 + Math.cos(a) * r, cy = 500 + Math.sin(a) * r;
    let n = 0, t = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { n += dark(cx + dx * rad * 0.7, cy + dy * rad * 0.7); t++; }
    return n / t;
  };
  // the crown, by the fiducial
  let best = -1e9, rot = -Math.PI / 2;
  for (let th = -Math.PI / 2 - 0.5; th <= -Math.PI / 2 + 0.5; th += 0.002) {
    let sc = 0;
    for (const d of [-1, 0, 1]) sc += disc(th + FIDUCIAL_AT + d * FIDUCIAL_DA, FIDUCIAL_R);
    for (const d of [-2.5, 2.5]) sc -= 0.6 * disc(th + FIDUCIAL_AT + d * FIDUCIAL_DA, FIDUCIAL_R);
    if (sc > best) { best = sc; rot = th; }
  }
  if (best < 2.4) return { rotation: rot, header: null, items: [], ok: false, reason: "The crown mark was not found." };

  const cell = (strand: number, sector: number, c: number) => {
    const bits: number[] = [];
    for (let i = 0; i < 16; i++) bits.push(disc(slotAngle(rot, sector, i % COLS), slotRadius(strand, c, i >> 3)) > 0.5 ? 1 : 0);
    return bits;
  };
  const header = parseHeader(cell(0, 11, 0), cell(0, 11, 1));
  if (!header) return { rotation: rot, header: null, items: [], ok: false, reason: "The header cell is damaged." };
  const strands = 1 + (header.kinds[0] ? 1 : 0) + (header.kinds[1] ? 1 : 0);
  const items: ReadItem[] = [];
  for (let s = 0; s < strands; s++) for (let sec = 0; sec < 11; sec++) for (let c = 0; c < 2; c++) {
    const r = parseConcept(cell(s, sec, c));
    if (!r) continue;
    const con = r.path ? conceptByPath(r.path) : null;
    items.push({ strand: s, sector: sec + 1, sectorName: lang === "pt" ? SECTORS[sec].pt : SECTORS[sec].en, cell: c, path: r.ok ? r.path : null, spelled: r.ok && !r.path, word: con ? wordFor(con, lang) : null, genus: con ? genusName(con.g, lang) : null, difference: con ? differenceName(con.g, con.d, lang) : null });
  }
  return { rotation: rot, header, items, ok: true };
}

/** A plain sentence of the reading, role by role. Words the tree knows are written in `lang`. */
export function readingText(r: Reading, lang: Lang = "en"): string {
  if (!r.ok || !r.header) return r.reason ?? "";
  const h = r.header, out: string[] = [];
  const tense = (i: number) => (lang === "pt" ? ["passado", "presente", "futuro"] : ["past", "present", "future"])[h.tense[i]];
  for (let s = 0; s < 3; s++) {
    const mine = r.items.filter((x) => x.strand === s && x.cell === 0);
    if (!mine.length) continue;
    const parts = mine.map((x) => `${x.sectorName} ${x.word ?? "?"}`);
    out.push(`${s === 0 ? (h.interrogative ? (lang === "pt" ? "pergunta" : "question") : (lang === "pt" ? "frase" : "sentence")) : (["", "and", "but", "nested"] as const)[h.kinds[s - 1]]} (${tense(s)}${h.negated[s] ? (lang === "pt" ? ", negada" : ", negated") : ""}) ${parts.join(", ")}`);
  }
  return out.join(" | ");
}
export { TENSES, BANDS, ROW_STEP, SECTOR_STEP };
