/** Public entry of the ORBIS engine: text in, glyph out, and back. */
import { parse, type ParseResult } from "./parser";
import { defaultSeed, layout } from "./grammar";
import { render, type RenderOptions } from "./render";
import { encode, decode, decodeAny, toJSON, type Glyph } from "./codec";
import { canonical, nodeCount, type Lang, type Mode, type Semantic } from "./semantic";
import { seedHex } from "./random";

export * from "./semantic";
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
  return render(layout(g.semantic, g.mode, g.seed), { meta: encode(g), ...opt });
}

export const sameSemantic = (a: Semantic, b: Semantic) => canonical(a) === canonical(b);
