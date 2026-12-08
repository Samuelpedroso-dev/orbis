/**
 * The margin code. Every glyph carries its own meaning in a ring of small dots at the edge,
 * one cell per concept, placed in the sector of its role. A reader can recover the concept paths,
 * the tense, the negation and the question from a plain picture, without the ORB1 code.
 *
 * Geometry. A sector is 30 degrees. A cell has 8 positions across 24 degrees (3 degrees apart)
 * and 2 rows. A strand owns a band of 4 rows, so a sector holds two cells per strand, the head
 * and its first modifier. The first three strands have bands. A fiducial of three dots at the
 * boundary before sector 1 tells the reader where the crown is.
 */
import { SECTOR_STEP, type Layout } from "./grammar";

export const MARK_RADIUS = 3.4;
export const COL_STEP = Math.PI / 60;          // 3 degrees
export const COLS = 8;
export const ROW_STEP = 9;
export const BANDS = [432, 468, 392];          // inner row radius of strand 0, 1 and 2
export const FIDUCIAL_R = 494;
export const FIDUCIAL_DA = 0.04;
export const FIDUCIAL_AT = -SECTOR_STEP / 2;   // relative to the crown rotation

/** Angle of a slot. `cell` is 0 for the head and 1 for the first modifier. */
export function slotAngle(rot: number, sector: number, col: number) { return rot + sector * SECTOR_STEP + (col - (COLS - 1) / 2) * COL_STEP; }
export function slotRadius(strand: number, cell: number, row: number) { return BANDS[strand] + (cell * 2 + row) * ROW_STEP; }

const parity = (bits: number[]) => bits.slice(0, 15).reduce((a, b) => a ^ b, 0);
const withParity = (bits: number[]) => { const b = bits.slice(0, 15); while (b.length < 15) b.push(0); b.push(parity(b)); return b; };
const num = (v: number, n: number) => Array.from({ length: n }, (_, i) => (v >> i) & 1);
const val = (bits: number[]) => bits.reduce((a, b, i) => a | (b << i), 0);

/** A concept cell, 16 bits. present, genus 6, difference 3, species 4, spelled 1, parity 1. */
export function conceptBits(path: string | null): number[] {
  if (!path) return withParity([1, ...num(0, 6), ...num(0, 3), ...num(0, 4), 1]);
  const [g, d, s] = path.split(".").map(Number);
  return withParity([1, ...num(g, 6), ...num(d, 3), ...num(s, 4), 0]);
}
export function parseConcept(bits: number[]): { path: string | null; ok: boolean } | null {
  if (!bits[0]) return bits.some(Boolean) ? { path: null, ok: false } : null;
  if (parity(bits) !== bits[15]) return { path: null, ok: false };
  if (bits[14]) return { path: null, ok: true };
  return { path: `${val(bits.slice(1, 7))}.${val(bits.slice(7, 10))}.${val(bits.slice(10, 14))}`, ok: true };
}

export type Kind = 0 | 1 | 2 | 3; // none, and, but, nested
export interface Header { tense: [number, number, number]; interrogative: boolean; negated: [boolean, boolean, boolean]; kinds: [Kind, Kind] }
const TENSE = { past: 0, present: 1, future: 2 } as const;
export const TENSES = ["past", "present", "future"] as const;
export function headerBits(h: Header): [number[], number[]] {
  const a = withParity([1, ...num(h.tense[0], 2), h.interrogative ? 1 : 0, +h.negated[0], +h.negated[1], +h.negated[2], ...num(h.kinds[0], 2), ...num(h.kinds[1], 2)]);
  const b = withParity([1, ...num(h.tense[1], 2), ...num(h.tense[2], 2)]);
  return [a, b];
}
export function parseHeader(a: number[], b: number[]): Header | null {
  if (!a[0] || parity(a) !== a[15]) return null;
  const hb = b[0] && parity(b) === b[15] ? b : [1, 1, 0, 1, 0];
  return {
    tense: [val(a.slice(1, 3)), val(hb.slice(1, 3)), val(hb.slice(3, 5))] as [number, number, number],
    interrogative: !!a[3], negated: [!!a[4], !!a[5], !!a[6]], kinds: [val(a.slice(7, 9)) as Kind, val(a.slice(9, 11)) as Kind],
  };
}

export interface Cell { strand: number; sector: number; cell: number; bits: number[] }

/** All cells of a layout, ready to draw or to compare with a reading. */
export function cellsOf(L: Layout): Cell[] {
  const out: Cell[] = [];
  const perSector = new Map<string, number>();
  const kinds: Kind[] = [0, 0];
  L.strands.forEach((s, i) => { if (i >= 1 && i <= 2) kinds[i - 1] = s.kind === "and" ? 1 : s.kind === "but" ? 2 : s.kind === "nested" ? 3 : 0; });
  for (const n of L.nodes) {
    if (n.strand > 2) continue;
    const key = `${n.strand}.${n.sector}`, c = perSector.get(key) ?? 0;
    if (c > 1) continue;
    perSector.set(key, c + 1);
    out.push({ strand: n.strand, sector: n.sector, cell: c, bits: conceptBits(n.cpath) });
  }
  const t = [0, 1, 2].map((i) => (L.strands[i] ? TENSE[L.strands[i].tense] : 1)) as [number, number, number];
  const [ha, hb] = headerBits({ tense: t, interrogative: !!L.open, negated: [0, 1, 2].map((i) => !!L.strands[i]?.negated) as [boolean, boolean, boolean], kinds: kinds as [Kind, Kind] });
  out.push({ strand: 0, sector: 11, cell: 0, bits: ha }, { strand: 0, sector: 11, cell: 1, bits: hb });
  return out;
}
