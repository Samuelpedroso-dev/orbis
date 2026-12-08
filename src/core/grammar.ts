/**
 * Symbolic grammar. Turns a semantic representation into a radial layout:
 * which strand each proposition lives on, where each role sits on the circle,
 * and which visual features each node carries. The renderer only draws this.
 * See docs/GRAMMAR.md for the meaning of every feature.
 */
import { fnv1a, mix, rng } from "./random";
import { canonical, type Entity, type Lang, type Mode, type RelationType, type Semantic, type Tense } from "./semantic";
import { resolve, strokeCode, type StrokeCode } from "./ontology";

export type Role = "predicate" | "agent" | "patient" | "relation" | "modifier";
export type Strand = { id: number; r: number; kind: "root" | "and" | "but" | "nested"; tense: Tense; negated: boolean; parent: number | null };

export interface GNode {
  strand: number;
  angle: number;
  role: Role;
  lemma: string;
  /** tendril count, from the concept family, or 1 for a spelled word */
  signature: number;
  /** relation type index, 0..8, for relation nodes (the sector now carries it) */
  rel: number;
  /** the twelve way sector the node sits in, 0 is the crown */
  sector: number;
  /** concept path "genus.difference.species", or null when the word is not in the tree and is spelled */
  cpath: string | null;
  /** how the concept is drawn */
  code: StrokeCode | null;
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

/** The twelve sectors, clockwise from the crown. Each has one fixed function. */
export const SECTORS: { key: string; en: string; pt: string }[] = [
  { key: "action", en: "Action", pt: "Ação" },
  { key: "agent", en: "Agent", pt: "Agente" },
  { key: "patient", en: "Patient", pt: "Paciente" },
  { key: "time", en: "Time", pt: "Tempo" },
  { key: "place", en: "Place", pt: "Lugar" },
  { key: "path", en: "Path", pt: "Trajetória" },
  { key: "company", en: "Company", pt: "Companhia" },
  { key: "instrument", en: "Instrument", pt: "Instrumento" },
  { key: "purpose", en: "Purpose", pt: "Finalidade" },
  { key: "possession", en: "Possession", pt: "Posse" },
  { key: "topic", en: "Topic", pt: "Tema" },
  { key: "link", en: "Link and mood", pt: "Ligação e tipo" },
];
export const RELATION_SECTOR: Record<RelationType, number> = { time: 3, location: 4, direction: 5, source: 5, accompaniment: 6, instrument: 7, purpose: 8, possession: 9, topic: 10 };
export const SECTOR_STEP = Math.PI / 6;

const ROLE_WEIGHT: Record<Role, number> = { predicate: 1, agent: 0.78, patient: 0.78, relation: 0.5, modifier: 0.3 };

/** Default seed: derived from the semantic structure, so the same meaning gives the same glyph. */
export const defaultSeed = (s: Semantic) => fnv1a(canonical(s));

export function layout(s: Semantic, mode: Mode, seed: number, lang: Lang = "en"): Layout {
  const r = rng(mix(seed, fnv1a(mode)));
  const rotation = -Math.PI / 2 + r.range(-0.35, 0.35);
  const strands: Strand[] = [], nodes: GNode[] = [], chords: [number, number][] = [];
  const R = 300;

  const other: Lang = lang === "en" ? "pt" : "en";
  const add = (n: Omit<GNode, "signature" | "weight" | "sector" | "cpath" | "code"> & { sector: number }) => {
    const c = resolve(n.lemma, lang) ?? resolve(n.lemma, other);
    const code = c ? strokeCode(c.g, c.d, c.s) : null;
    nodes.push({ ...n, cpath: c ? c.path : null, code, signature: code ? code.tendrils : 1, weight: ROLE_WEIGHT[n.role] });
    return nodes.length - 1;
  };
  const sectorAngle = (k: number) => rotation + k * SECTOR_STEP;
  const addEntity = (e: Entity, strand: number, sector: number, role: Role) => {
    const i = add({ strand, angle: sectorAngle(sector), sector, role, lemma: e.head, rel: 0, parent: null });
    e.modifiers.forEach((m, k) => add({ strand, angle: sectorAngle(sector) + (k % 2 ? -1 : 1) * 0.1 * (1 + (k >> 1)), sector, role: "modifier", lemma: m, rel: 0, parent: i }));
    return i;
  };

  s.propositions.forEach((p, pi) => {
    const linkKind = pi === 0 ? "root" : s.links[pi - 1];
    const nestedParent = s.propositions.findIndex((q) => q.clause === pi);
    const kind: Strand["kind"] = nestedParent >= 0 ? "nested" : (linkKind as Strand["kind"]);
    const sr = kind === "root" ? R : kind === "nested" ? R * 0.56 - (strands.filter((x) => x.kind === "nested").length * 40) : R + (kind === "but" ? -34 : 34) * (1 + strands.filter((x) => x.kind === "and" || x.kind === "but").length * 0.5);
    strands.push({ id: pi, r: sr, kind, tense: p.predicate.tense, negated: p.predicate.negated, parent: nestedParent >= 0 ? nestedParent : null });

    const pred = add({ strand: pi, angle: sectorAngle(0), sector: 0, role: "predicate", lemma: p.predicate.lemma, rel: 0, parent: null });
    p.predicate.modifiers.forEach((m, k) => add({ strand: pi, angle: sectorAngle(0) + (k % 2 ? -1 : 1) * 0.1 * (1 + (k >> 1)), sector: 0, role: "modifier", lemma: m, rel: 0, parent: pred }));
    const ag = p.agent ? addEntity(p.agent, pi, 1, "agent") : null;
    const pa = p.patient ? addEntity(p.patient, pi, 2, "patient") : null;
    const used = new Map<number, number>();
    p.relations.forEach((rel) => {
      const sec = RELATION_SECTOR[rel.type], k = used.get(sec) ?? 0;
      used.set(sec, k + 1);
      const a = sectorAngle(sec) + (k % 2 ? -1 : 1) * 0.12 * Math.ceil(k / 2);
      const i = add({ strand: pi, angle: a, sector: sec, role: "relation", lemma: rel.entity.head, rel: 0, parent: pred });
      nodes[i].rel = Object.keys(RELATION_SECTOR).indexOf(rel.type);
      rel.entity.modifiers.forEach((m, j) => add({ strand: pi, angle: a + 0.1 * (j + 1), sector: sec, role: "modifier", lemma: m, rel: 0, parent: i }));
      chords.push([pred, i]);
    });
    if (ag !== null && pa !== null) chords.push([ag, pa]);
    if (nestedParent >= 0) {
      const host = nodes.findIndex((n) => n.strand === nestedParent && n.role === "predicate");
      if (host >= 0) chords.push([host, pred]);
    }
  });

  const open = s.mood === "interrogative" ? { at: rotation + 11 * SECTOR_STEP, size: 0.42 } : null;
  return { seed, mode, rotation, strands, nodes, chords, open, tense: s.propositions[0].predicate.tense };
}
