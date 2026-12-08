/** Public entry of the ORBIS engine: text in, glyph out, and back. */
import { parse, type ParseResult } from "./parser";
import { defaultSeed, layout } from "./grammar";
import { render, type RenderOptions } from "./render";
import { encode, decode, decodeAny, toJSON, type Glyph } from "./codec";
import { canonical, nodeCount, type Lang, type Mode, type Semantic } from "./semantic";
import { seedHex } from "./random";
import { SECTORS, type Role } from "./grammar";
import { genusName, differenceName, resolve, wordFor, conceptCount, ONTOLOGY_VERSION } from "./ontology";

export * from "./semantic";
export { SECTORS, conceptCount, ONTOLOGY_VERSION, resolve };
export { parse, layout, render, encode, decode, decodeAny, toJSON, defaultSeed, seedHex };
export type { Glyph, ParseResult, RenderOptions };

export interface Metrics { structure: "Simple" | "Compound" | "Complex"; confidence: number; entropy: number; nodes: number }

export function metrics(s: Semantic, coverage: number, code: string): Metrics {
  const nodes = nodeCount(s);
  const nested = s.links.includes("nested"), coord = s.links.some((l) => l !== "nested");
  const structure = nested || nodes > 9 ? "Complex" : coord || nodes > 5 ? "Compound" : "Simple";
  const body = code.split(".")[1] || "";
  const freq = new Map<string, number>();
  for (const ch of body) freq.set(ch, (freq.get(ch) || 0) + 1);
  let entropy = 0;
  for (const n of freq.values()) { const p = n / body.length; entropy -= p * Math.log2(p); }
  return { structure, confidence: coverage, entropy: Math.round(entropy * 100) / 100, nodes };
}

/** Full pipeline. The seed defaults to a hash of the semantic structure. */
export function generate(text: string, mode: Mode, opts: { lang?: Lang; seed?: number } = {}) {
  const parsed = parse(text, opts.lang);
  const seed = opts.seed ?? defaultSeed(parsed.semantic);
  const glyph: Glyph = { input: text.trim(), lang: parsed.lang, semantic: parsed.semantic, mode, seed };
  return { glyph, parsed, code: encode(glyph) };
}

export function svgFor(g: Glyph, opt: RenderOptions = {}) {
  return render(layout(g.semantic, g.mode, g.seed, g.lang), { meta: encode(g), ...opt });
}

export const sameSemantic = (a: Semantic, b: Semantic) => canonical(a) === canonical(b);

export interface ReadItem {
  strand: number; sector: number; sectorName: string; role: Role; lemma: string;
  /** the same concept in the requested language, or the original word when the concept is not in the tree */
  word: string; path: string | null; genus: string | null; difference: string | null; spelled: boolean;
}

/** Reads a glyph sector by sector. The words are given in `lang`, so a glyph made in Portuguese can be read in English. */
export function read(g: Glyph, lang: Lang = g.lang): ReadItem[] {
  const L = layout(g.semantic, g.mode, g.seed, g.lang);
  return L.nodes.map((n) => {
    const c = n.cpath ? resolve(n.lemma, g.lang) ?? resolve(n.lemma, g.lang === "en" ? "pt" : "en") : null;
    return {
      strand: n.strand, sector: n.sector + 1, sectorName: lang === "pt" ? SECTORS[n.sector].pt : SECTORS[n.sector].en, role: n.role, lemma: n.lemma,
      word: c ? wordFor(c, lang) : n.lemma, path: c ? c.path : null,
      genus: c ? genusName(c.g, lang) : null, difference: c ? differenceName(c.g, c.d, lang) : null, spelled: !c,
    };
  }).sort((a, b) => a.strand - b.strand || a.sector - b.sector);
}

/** Returns the same semantic structure with every known concept written in another language. */
export function translate(s: Semantic, from: Lang, to: Lang): Semantic {
  const w = (x: string) => { const c = resolve(x, from) ?? resolve(x, from === "en" ? "pt" : "en"); return c ? wordFor(c, to) : x; };
  const ent = (e: { head: string; modifiers: string[] } | null) => (e ? { head: w(e.head), modifiers: e.modifiers.map(w) } : null);
  return {
    ...s,
    propositions: s.propositions.map((p) => ({
      ...p,
      predicate: { ...p.predicate, lemma: w(p.predicate.lemma), modifiers: p.predicate.modifiers.map(w) },
      agent: ent(p.agent), patient: ent(p.patient),
      relations: p.relations.map((r) => ({ ...r, entity: ent(r.entity)! })),
    })),
  };
}

/** Share of non modifier words that the concept tree knows. The rest are drawn as spelled words. */
export function conceptCoverage(g: Glyph): number {
  const items = read(g).filter((i) => i.role !== "modifier");
  return items.length ? items.filter((i) => !i.spelled).length / items.length : 1;
}

export { readRaster, readingText } from "./reader";
