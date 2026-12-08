/**
 * The semantic representation. This is the only thing the renderer and the codec see.
 * The parser produces it from text, and a decoded glyph returns exactly this.
 */

export const SCHEMA_VERSION = 1;

export type Lang = "en" | "pt";
export type Tense = "past" | "present" | "future";
export type Mood = "declarative" | "interrogative";
export type Mode = "ORBIS" | "NEXUS" | "AETHER" | "CHRONOS";
export const MODES: Mode[] = ["ORBIS", "NEXUS", "AETHER", "CHRONOS"];

export type RelationType =
  | "location" | "direction" | "source" | "accompaniment" | "possession"
  | "purpose" | "topic" | "instrument" | "time";
export const RELATION_TYPES: RelationType[] = ["location", "direction", "source", "accompaniment", "possession", "purpose", "topic", "instrument", "time"];

export interface Entity {
  head: string;          // lemma of the head word
  modifiers: string[];   // adjectives, quantifiers, possessives kept as lemmas
}

export interface Relation {
  type: RelationType;
  entity: Entity;
}

export interface Proposition {
  predicate: { lemma: string; tense: Tense; negated: boolean; modifiers: string[] };
  agent: Entity | null;
  patient: Entity | null;
  /** index of a nested proposition used as the patient ("I know that ...") */
  clause: number | null;
  relations: Relation[];
}

export interface Semantic {
  mood: Mood;
  /** propositions[0] is the root. Others are coordinated ("and") or nested through clause. */
  propositions: Proposition[];
  /** how propositions beyond the root attach: coordinated with the root, or nested */
  links: ("and" | "but" | "nested")[];
}

/** Canonical JSON with stable key order, used for hashing and the codec. */
export function canonical(s: Semantic): string {
  const ent = (e: Entity | null) => (e ? { h: e.head, m: e.modifiers } : null);
  return JSON.stringify({
    o: s.mood === "interrogative" ? 1 : 0,
    l: s.links,
    p: s.propositions.map((p) => ({
      v: p.predicate.lemma, t: p.predicate.tense, n: p.predicate.negated ? 1 : 0, vm: p.predicate.modifiers,
      a: ent(p.agent), b: ent(p.patient), c: p.clause,
      r: p.relations.map((r) => ({ t: r.type, e: ent(r.entity) })),
    })),
  });
}

export function fromCanonical(json: string): Semantic {
  const d = JSON.parse(json);
  const ent = (e: any): Entity | null => (e ? { head: String(e.h), modifiers: (e.m || []).map(String) } : null);
  return {
    mood: d.o ? "interrogative" : "declarative",
    links: d.l,
    propositions: d.p.map((p: any) => ({
      predicate: { lemma: String(p.v), tense: p.t, negated: !!p.n, modifiers: (p.vm || []).map(String) },
      agent: ent(p.a), patient: ent(p.b), clause: p.c ?? null,
      relations: (p.r || []).map((r: any) => ({ type: r.t, entity: ent(r.e)! })),
    })),
  };
}

/** Count of meaningful nodes, used for structure class and layout density. */
export function nodeCount(s: Semantic): number {
  return s.propositions.reduce((n, p) =>
    n + 1 + (p.agent ? 1 + p.agent.modifiers.length : 0) + (p.patient ? 1 + p.patient.modifiers.length : 0)
      + p.predicate.modifiers.length + p.relations.reduce((k, r) => k + 1 + r.entity.modifiers.length, 0), 0);
}
