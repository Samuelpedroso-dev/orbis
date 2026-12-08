import { describe, expect, it } from "vitest";
import { Resvg } from "@resvg/resvg-js";
import { generate, svgFor, layout, read, MODES } from "../src/core";
import { cellsOf, parseConcept } from "../src/core/marks";
import { readRaster, readingText } from "../src/core/reader";

function gray(svg: string, size = 1000) {
  const png = new Resvg(svg, { fitTo: { mode: "width", value: size }, background: "#ECE8DF" }).render();
  const px = png.pixels, g = new Uint8Array(size * size);
  for (let i = 0; i < g.length; i++) g[i] = (px[i * 4] * 0.3 + px[i * 4 + 1] * 0.59 + px[i * 4 + 2] * 0.11) | 0;
  return g;
}
const SAMPLES = [
  "The beginning contains the end.", "Eu quero aprender a sua língua", "Nós não vamos comer pão amanhã", "Did you see the child yesterday?",
  "I know that the river remembers the mountain", "Ela escreveu uma carta para o irmão e ele respondeu", "I will go to the city with my friend", "A mãe canta para a criança",
];

describe("margin code and reader", () => {
  it("reads every concept back from the picture alone", () => {
    let total = 0, good = 0;
    for (const t of SAMPLES) for (const m of MODES) {
      const g = generate(t, m).glyph;
      const L = layout(g.semantic, g.mode, g.seed, g.lang);
      const r = readRaster(gray(svgFor(g, { background: true })), 1000);
      expect(r.ok, `${t} ${m} ${r.reason}`).toBe(true);
      for (const c of cellsOf(L).filter((c) => !(c.sector === 11 && c.strand === 0))) {
        const want = parseConcept(c.bits)!;
        total++;
        const got = r.items.find((x) => x.strand === c.strand && x.sector === c.sector + 1 && x.cell === c.cell);
        if (got && got.path === want.path && got.spelled === (want.path === null)) good++;
      }
    }
    console.log('accuracy',good,total);
    expect(good / total).toBeGreaterThan(0.97);
  }, 120000);
  it("recovers tense, negation, question and strands", () => {
    const g = generate("Nós não vamos comer pão amanhã", "ORBIS").glyph;
    const r = readRaster(gray(svgFor(g, { background: true })), 1000, "en");
    expect(r.header?.tense[0]).toBe(2);
    expect(r.header?.negated[0]).toBe(true);
    const q = readRaster(gray(svgFor(generate("Did you see the child yesterday?", "ORBIS").glyph, { background: true })), 1000);
    expect(q.header?.interrogative).toBe(true);
    const c = readRaster(gray(svgFor(generate("I know that the river remembers the mountain", "ORBIS").glyph, { background: true })), 1000);
    expect(c.header?.kinds[0]).toBe(3);
  });
  it("reads a glyph made in portuguese as english words", () => {
    const g = generate("O rio lembra a montanha", "ORBIS").glyph;
    const txt = readingText(readRaster(gray(svgFor(g, { background: true })), 1000, "en"), "en");
    expect(txt).toMatch(/river/);
    expect(txt).toMatch(/mountain/);
  });
  it("survives a smaller picture", () => {
    const g = generate("I will go to the city with my friend", "ORBIS").glyph;
    const r = readRaster(gray(svgFor(g, { background: true }), 700), 700);
    expect(r.ok).toBe(true);
    expect(readingText(r, "en")).toMatch(/city/);
  });
});

describe("modal verbs", () => {
  it("keeps the infinitive as predicate in both languages", () => {
    for (const t of ["I want to learn your language", "Eu quero aprender a sua língua"]) {
      const items = read(generate(t, "ORBIS").glyph);
      expect(items.find((x) => x.role === "predicate")?.lemma).toMatch(/learn|aprender/);
      expect(items.some((x) => x.role === "modifier" && /want|querer/.test(x.lemma))).toBe(true);
    }
  });
});
