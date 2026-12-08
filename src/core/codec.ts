/**
 * Reversible encoding. A glyph carries its exact semantic structure, mode and seed,
 * as a short code string, inside the SVG metadata and in the JSON export.
 * Decoding returns what was stored. It never guesses the meaning of an unknown image.
 */
import { fnv1a, seedHex } from "./random";
import { SCHEMA_VERSION, canonical, fromCanonical, MODES, type Lang, type Mode, type Semantic } from "./semantic";
import { layout, SECTORS, type Layout } from "./grammar";
import { ONTOLOGY_VERSION } from "./ontology";

export interface Glyph {
  input: string;
  lang: Lang;
  semantic: Semantic;
  mode: Mode;
  seed: number;
}

const b64e = (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const b64d = (s: string) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)));

export function encode(g: Glyph): string {
  const body = b64e(JSON.stringify({ v: SCHEMA_VERSION, i: g.input, l: g.lang, m: g.mode, s: g.seed >>> 0, g: JSON.parse(canonical(g.semantic)) }));
  return `ORB${SCHEMA_VERSION}.${body}.${(fnv1a(body) >>> 8).toString(16).padStart(6, "0")}`;
}

export class DecodeError extends Error {}

export function decode(code: string): Glyph {
  const m = /ORB(\d+)\.([A-Za-z0-9_-]+)\.([0-9a-f]{6})/.exec(code.trim());
  if (!m) throw new DecodeError("This is not an ORBIS code. Codes start with ORB1.");
  if (+m[1] !== SCHEMA_VERSION) throw new DecodeError(`Schema version ${m[1]} is not supported by this build.`);
  if ((fnv1a(m[2]) >>> 8).toString(16).padStart(6, "0") !== m[3]) throw new DecodeError("The code is damaged. Its checksum does not match.");
  let d: any;
  try { d = JSON.parse(b64d(m[2])); } catch { throw new DecodeError("The code could not be read."); }
  if (!MODES.includes(d.m)) throw new DecodeError("Unknown rendering mode in the code.");
  return { input: String(d.i ?? ""), lang: d.l === "pt" ? "pt" : "en", mode: d.m, seed: d.s >>> 0, semantic: fromCanonical(JSON.stringify(d.g)) };
}

/** Accepts a code, an exported JSON or an exported SVG. */
export function decodeAny(text: string): Glyph {
  const t = text.trim();
  if (t.startsWith("{")) {
    let j: any;
    try { j = JSON.parse(t); } catch { throw new DecodeError("The JSON file could not be parsed."); }
    if (j.schema !== "orbis.glyph" || typeof j.code !== "string") throw new DecodeError("This JSON was not exported by ORBIS.");
    return decode(j.code);
  }
  if (t.startsWith("<")) {
    const m = /<orbis[^>]*>([^<]+)<\/orbis>/.exec(t);
    if (!m) throw new DecodeError("This SVG has no ORBIS metadata, so its meaning cannot be recovered.");
    return decode(m[1].replace(/&amp;/g, "&"));
  }
  return decode(t);
}

export function toJSON(g: Glyph, extra: { coverage?: number; metrics?: object } = {}) {
  const L: Layout = layout(g.semantic, g.mode, g.seed, g.lang);
  return {
    schema: "orbis.glyph",
    ontology: ONTOLOGY_VERSION,
    version: SCHEMA_VERSION,
    input: g.input,
    language: g.lang,
    semantic: g.semantic,
    mode: g.mode,
    seed: g.seed >>> 0,
    seedHex: seedHex(g.seed),
    geometry: {
      viewBox: [0, 0, 1000, 1000],
      rotation: +L.rotation.toFixed(4),
      open: L.open,
      strands: L.strands.map((s) => ({ radius: +s.r.toFixed(2), kind: s.kind, tense: s.tense, negated: s.negated, parent: s.parent })),
      nodes: L.nodes.map((n) => ({ role: n.role, lemma: n.lemma, strand: n.strand, sector: n.sector + 1, sectorName: SECTORS[n.sector].en, concept: n.cpath, angle: +n.angle.toFixed(4), tendrils: n.signature, parent: n.parent })),
      chords: L.chords,
    },
    ...extra,
    code: encode(g),
  };
}
