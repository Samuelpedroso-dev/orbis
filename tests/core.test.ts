import { describe, expect, it } from "vitest";
import { generate, svgFor, decode, decodeAny, encode, toJSON, parse, MODES, canonical, layout, render } from "../src/core";

const SAMPLES = [
  "The beginning contains the end.",
  "Eu quero aprender a sua língua",
  "Nós não vamos comer pão amanhã",
  "Did you see the child yesterday?",
  "I know that the river remembers the mountain",
  "Ela escreveu uma carta para o irmão e ele respondeu",
];

describe("parser", () => {
  it("reads subject, predicate and object", () => {
    const p = parse("The beginning contains the end.").semantic.propositions[0];
    expect(p.agent?.head).toBe("beginning");
    expect(p.predicate.lemma).toBe("contain");
    expect(p.patient?.head).toBe("end");
    expect(p.predicate.tense).toBe("present");
  });
  it("reads portuguese tense, negation and inferred subject", () => {
    const r = parse("Nós não vamos comer pão amanhã");
    const p = r.semantic.propositions[0];
    expect(r.lang).toBe("pt");
    expect(p.predicate.lemma).toBe("comer");
    expect(p.predicate.tense).toBe("future");
    expect(p.predicate.negated).toBe(true);
    expect(p.agent?.head).toBe("nós");
    expect(p.patient?.head).toBe("pão");
  });
  it("reads questions and past tense", () => {
    const r = parse("Did you see the child yesterday?");
    expect(r.semantic.mood).toBe("interrogative");
    expect(r.semantic.propositions[0].predicate.tense).toBe("past");
    expect(r.semantic.propositions[0].agent?.head).toBe("you");
  });
  it("nests a that clause", () => {
    const r = parse("I know that the river remembers the mountain");
    expect(r.semantic.propositions.length).toBe(2);
    expect(r.semantic.propositions[0].clause).toBe(1);
    expect(r.semantic.links).toEqual(["nested"]);
  });
  it("coordinates two clauses and keeps relations", () => {
    const r = parse("Ela escreveu uma carta para o irmão e ele respondeu");
    expect(r.semantic.propositions.length).toBe(2);
    expect(r.semantic.propositions[0].relations[0].type).toBe("direction");
  });
  it("refuses empty input", () => {
    expect(() => parse("   ")).toThrow();
  });
});

describe("determinism", () => {
  it("same structure, mode and seed give the same svg", () => {
    for (const t of SAMPLES) for (const m of MODES) {
      const a = generate(t, m), b = generate(t, m);
      expect(svgFor(a.glyph)).toBe(svgFor(b.glyph));
    }
  });
  it("a different seed changes the geometry but not the meaning", () => {
    const a = generate(SAMPLES[0], "ORBIS"), b = generate(SAMPLES[0], "ORBIS", { seed: 12345 });
    expect(svgFor(a.glyph)).not.toBe(svgFor(b.glyph));
    expect(canonical(a.glyph.semantic)).toBe(canonical(b.glyph.semantic));
  });
  it("different meaning gives a different glyph", () => {
    expect(svgFor(generate("The beginning contains the end.", "ORBIS").glyph)).not.toBe(svgFor(generate("The end contains the beginning.", "ORBIS").glyph));
  });
  it("renders genuine vector output with no NaN", () => {
    for (const t of SAMPLES) for (const m of MODES) {
      const svg = render(layout(generate(t, m).glyph.semantic, m, 7));
      expect(svg.startsWith("<svg")).toBe(true);
      expect(svg).not.toMatch(/NaN|undefined|Infinity/);
    }
  });
});

describe("encode and decode", () => {
  it("round trips the exact semantic structure", () => {
    for (const t of SAMPLES) for (const m of MODES) {
      const { glyph, code } = generate(t, m);
      const back = decode(code);
      expect(canonical(back.semantic)).toBe(canonical(glyph.semantic));
      expect(back.mode).toBe(m);
      expect(back.seed).toBe(glyph.seed);
      expect(back.input).toBe(glyph.input);
      expect(encode(back)).toBe(code);
    }
  });
  it("decodes from exported svg and json", () => {
    const { glyph, code } = generate(SAMPLES[1], "AETHER");
    expect(decodeAny(svgFor(glyph)).seed).toBe(glyph.seed);
    const json = JSON.stringify(toJSON(glyph));
    expect(decodeAny(json).semantic).toEqual(decode(code).semantic);
    const j = JSON.parse(json);
    for (const k of ["schema", "version", "input", "language", "semantic", "mode", "seed", "geometry"]) expect(j).toHaveProperty(k);
  });
  it("rejects damaged codes", () => {
    const { code } = generate(SAMPLES[0], "ORBIS");
    const broken = code.slice(0, 12) + (code[12] === "A" ? "B" : "A") + code.slice(13);
    expect(() => decode(broken)).toThrow();
    expect(() => decodeAny("<svg></svg>")).toThrow();
  });
});

import { GENERA, conceptCount, resolve, strokeCode } from "../src/core/ontology";
import { SECTORS, SECTOR_STEP } from "../src/core/grammar";
import { read, translate, conceptCoverage } from "../src/core";

describe("concept tree", () => {
  it("keeps to the size limits", () => {
    expect(GENERA.length).toBeLessThanOrEqual(40);
    for (const g of GENERA) {
      expect(g.differences.length).toBeLessThanOrEqual(8);
      for (const d of g.differences) {
        expect(d.species.length).toBeLessThanOrEqual(16);
        for (const sp of d.species) { expect(sp.en.length).toBeGreaterThan(0); expect(sp.pt.length).toBeGreaterThan(0); }
      }
    }
    expect(conceptCount()).toBeGreaterThan(500);
  });
  it("gives every genus its own stroke family and tip", () => {
    const seen = new Set(GENERA.map((g) => { const c = strokeCode(g.id, 0, 0); return `${c.family}.${c.tip}`; }));
    expect(seen.size).toBe(GENERA.length);
  });
  it("resolves the same concept from both languages", () => {
    for (const [en, pt] of [["river", "rio"], ["child", "criança"], ["learn", "aprender"], ["tomorrow", "amanhã"], ["bread", "pão"]]) {
      expect(resolve(en, "en")?.path).toBeDefined();
      expect(resolve(en, "en")?.path).toBe(resolve(pt, "pt")?.path);
    }
  });
  it("draws related words as relatives and the same concept the same way", () => {
    const a = resolve("river", "en")!, b = resolve("sea", "en")!, c = resolve("child", "en")!;
    expect(strokeCode(a.g, a.d, a.s).family).toBe(strokeCode(b.g, b.d, b.s).family);
    expect(strokeCode(a.g, a.d, a.s).family).not.toBe(strokeCode(c.g, c.d, c.s).family);
  });
});

describe("twelve sectors", () => {
  it("puts every role at the angle of its own sector", () => {
    const g = generate("I will go to the city with my friend", "ORBIS").glyph;
    const L = layout(g.semantic, g.mode, g.seed, g.lang);
    for (const n of L.nodes.filter((x) => x.role !== "modifier")) {
      const want = L.rotation + n.sector * SECTOR_STEP;
      expect(Math.abs(Math.atan2(Math.sin(n.angle - want), Math.cos(n.angle - want)))).toBeLessThan(0.25);
    }
    const sectors = Object.fromEntries(L.nodes.map((n) => [n.role + ":" + n.lemma, n.sector]));
    expect(sectors["predicate:go"]).toBe(0);
    expect(sectors["agent:i"]).toBe(1);
    expect(sectors["relation:city"]).toBe(5);
    expect(sectors["relation:friend"]).toBe(6);
  });
  it("has twelve named sectors", () => { expect(SECTORS.length).toBe(12); });
  it("reads a glyph back in the other language", () => {
    const g = generate("Eu quero aprender a sua língua", "ORBIS").glyph;
    const en = read(g, "en").map((r) => r.word);
    expect(en).toContain("learn");
    expect(en).toContain("i");
    const t = translate(g.semantic, "pt", "en");
    expect(t.propositions[0].predicate.lemma).toBe("learn");
    expect(translate(generate("Eu quero ajudar", "ORBIS").glyph.semantic, "pt", "en").propositions[0].predicate.lemma).toBeTruthy();
  });
  it("marks unknown words as spelled and reports coverage", () => {
    const g = generate("Zorblax contains the end", "ORBIS").glyph;
    expect(read(g).some((r) => r.spelled)).toBe(true);
    expect(conceptCoverage(g)).toBeLessThan(1);
  });
  it("draws the same concept with the same stroke code in either language", () => {
    const a = layout(generate("The river remembers the mountain", "ORBIS").glyph.semantic, "ORBIS", 1, "en");
    const b = layout(generate("O rio lembra a montanha", "ORBIS").glyph.semantic, "ORBIS", 1, "pt");
    const code = (L: typeof a, role: string) => L.nodes.find((n) => n.role === role)!.cpath;
    expect(code(a, "agent")).toBe(code(b, "agent"));
    expect(code(a, "patient")).toBe(code(b, "patient"));
  });
});
