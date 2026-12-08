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
