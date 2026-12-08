/**
 * Symbolic grammar. Turns a semantic representation into a radial layout:
 * which strand each proposition lives on, where each role sits on the circle,
 * and which visual features each node carries. The renderer only draws this.
 * See docs/GRAMMAR.md for the meaning of every feature.
 */
import { fnv1a, mix, rng } from "./random";
import { RELATION_TYPES, canonical, type Entity, type Mode, type Semantic, type Tense } from "./semantic";

export type Role = "predicate" | "agent" | "patient" | "relation" | "modifier";
export type Strand = { id: number; r: number; kind: "root" | "and" | "but" | "nested"; tense: Tense; negated: boolean; parent: number | null };

export interface GNode {
  strand: number;
  angle: number;
  role: Role;
  lemma: string;
  /** tendril count, from the lemma hash: same word, same signature */
  signature: number;
  /** relation type index, 0..8, for relation nodes */
  rel: number;
  weight: number;
  /** the node this modifier or relation hangs from */
  parent: number | null;
}

export interface Layout {
  seed: number;
  mode: Mode;
  rotation: number;
  strands: Strand[];
  nodes: GNode[];
  /** pairs of node indexes drawn as inner filaments */
  chords: [number, number][];
  open: { at: number; size: number } | null;
  tense: Tense;
}

const ROLE_WEIGHT: Record<Role, number> = { predicate: 1, agent: 0.78, patient: 0.78, relation: 0.5, modifier: 0.3 };
export const lemmaSignature = (lemma: string) => 2 + (fnv1a(lemma.toLowerCase()) % 4);

/** Default seed: derived from the semantic structure, so the same meaning gives the same glyph. */
export const defaultSeed = (s: Semantic) => fnv1a(canonical(s));

export function layout(s: Semantic, mode: Mode, seed: number): Layout {
  const r = rng(mix(seed, fnv1a(mode)));
  const rotation = -Math.PI / 2 + r.range(-0.35, 0.35);
  const strands: Strand[] = [], nodes: GNode[] = [], chords: [number, number][] = [];
  const R = 300;

  const add = (n: Omit<GNode, "signature" | "weight">) => {
    nodes.push({ ...n, signature: lemmaSignature(n.lemma), weight: ROLE_WEIGHT[n.role] });
    return nodes.length - 1;
  };
  const addEntity = (e: Entity, strand: number, angle: number, role: Role, dir: 1 | -1) => {
    const i = add({ strand, angle, role, lemma: e.head, rel: 0, parent: null });
    e.modifiers.forEach((m, k) => add({ strand, angle: angle + dir * 0.2 * (k + 1), role: "modifier", lemma: m, rel: 0, parent: i }));
    return i;
  };

  s.propositions.forEach((p, pi) => {
    const linkKind = pi === 0 ? "root" : s.links[pi - 1];
    const nestedParent = s.propositions.findIndex((q) => q.clause === pi);
    const kind: Strand["kind"] = nestedParent >= 0 ? "nested" : (linkKind as Strand["kind"]);
    const sr = kind === "root" ? R : kind === "nested" ? R * 0.56 - (strands.filter((x) => x.kind === "nested").length * 40) : R + (kind === "but" ? -18 : 18) * (1 + strands.filter((x) => x.kind === "and" || x.kind === "but").length * 0.6);
    strands.push({ id: pi, r: sr, kind, tense: p.predicate.tense, negated: p.predicate.negated, parent: nestedParent >= 0 ? nestedParent : null });

    // coordinated strands rotate half a turn so their roles do not collide with the root
    const base = rotation + (kind === "and" || kind === "but" ? Math.PI * (pi % 2 ? 1 : 0.5) : kind === "nested" ? 0.6 : 0);
    const pred = add({ strand: pi, angle: base, role: "predicate", lemma: p.predicate.lemma, rel: 0, parent: null });
    p.predicate.modifiers.forEach((m, k) => add({ strand: pi, angle: base + (k % 2 ? -1 : 1) * 0.22 * (1 + (k >> 1)), role: "modifier", lemma: m, rel: 0, parent: pred }));
    const ag = p.agent ? addEntity(p.agent, pi, base - 2.05, "agent", -1) : null;
    const pa = p.patient ? addEntity(p.patient, pi, base + 2.05, "patient", 1) : null;
    const nr = p.relations.length;
    p.relations.forEach((rel, k) => {
      const a = base + Math.PI + (nr === 1 ? 0 : (k / (nr - 1) - 0.5) * 1.1);
      const i = add({ strand: pi, angle: a, role: "relation", lemma: rel.entity.head, rel: RELATION_TYPES.indexOf(rel.type), parent: pred });
      rel.entity.modifiers.forEach((m, j) => add({ strand: pi, angle: a + 0.16 * (j + 1), role: "modifier", lemma: m, rel: 0, parent: i }));
      chords.push([pred, i]);
    });
    if (ag !== null && pa !== null) chords.push([ag, pa]);
    if (nestedParent >= 0) {
      const host = nodes.findIndex((n) => n.strand === nestedParent && n.role === "predicate");
      if (host >= 0) chords.push([host, pred]);
    }
  });

  const open = s.mood === "interrogative" ? { at: rotation + Math.PI + 0.9, size: 0.42 } : null;
  return { seed, mode, rotation, strands, nodes, chords, open, tense: s.propositions[0].predicate.tense };
}
