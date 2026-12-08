/**
 * A constrained rule based parser for short English and Portuguese sentences.
 * It recognises one main verb per clause, the noun phrases around it,
 * prepositional relations, negation, tense, questions, coordination and
 * one level of "that / que" subordination. It does not understand idioms,
 * passive voice, relative clauses or long sentences, and it says so through
 * the coverage score.
 */
import { EN, PT, PT_COPULA, PT_PERSON, PT_VERBS, enNoun, enVerb, strip } from "./lexicon";
import type { Entity, Lang, Proposition, Relation, Semantic, Tense } from "./semantic";

export interface ParseResult {
  semantic: Semantic;
  lang: Lang;
  /** share of tokens the parser could place in the structure, from 0 to 1 */
  coverage: number;
  /** words that were read but left out of the structure */
  ignored: string[];
  notes: string[];
}

type Tok = { raw: string; w: string; used: boolean };

export function detectLang(text: string): Lang {
  const t = strip(text.toLowerCase());
  const pt = (t.match(/\b(o|a|os|as|um|uma|de|do|da|que|nao|eu|voce|com|para|em|no|na|e|é|sou|esta|isso)\b/g) || []).length + (/[ãõçáéíóúâêô]/.test(text.toLowerCase()) ? 2 : 0);
  const en = (t.match(/\b(the|a|an|of|to|and|is|are|i|you|it|not|with|in|on|that|this|was|will)\b/g) || []).length;
  return pt > en ? "pt" : "en";
}

function tokenize(text: string, lang: Lang): Tok[] {
  let t = text.toLowerCase().replace(/[’']/g, "'");
  if (lang === "en") t = t.replace(/n't\b/g, "nt").replace(/'(m|re|s|ve|ll|d)\b/g, (_, x) => ({ m: " am", re: " are", s: " is", ve: " have", ll: " will", d: " would" } as any)[x]);
  if (lang === "pt") t = t.replace(/\ba gente\b/g, "nós");
  return (t.match(/[\p{L}\p{N}]+/gu) || []).map((raw) => ({ raw, w: strip(raw), used: false }));
}

/* -------- verbs -------- */
type VerbHit = { i: number; lemma: string; tense: Tense | null; person: number; copula: boolean; neg: boolean; consumed: number[] };

function findVerbEn(toks: Tok[], from: number, to: number): VerbHit | null {
  for (let i = from; i < to; i++) {
    const w = toks[i].w, prev = toks[i - 1]?.w;
    if (EN.det.has(prev || "") || EN.poss.has(prev || "")) continue;
    const aux = EN.aux.get(w);
    if (aux) {
      // auxiliary followed by a verb within two words ("will not go", "did you see")
      let j = i + 1, neg = !!aux.neg;
      const consumed = [i];
      while (j < to && j <= i + 3) {
        const x = toks[j].w;
        if (EN.neg.has(x)) { neg = true; consumed.push(j); j++; continue; }
        if (EN.pron.has(x) && !EN.aux.has(x)) { j++; continue; }
        const v = enVerb(x);
        if (v && !EN.aux.has(x)) { consumed.push(j); return { i: j, lemma: v.lemma, tense: aux.tense ?? v.tense ?? (x.endsWith("ing") ? "present" : null), person: 0, copula: false, neg, consumed }; }
        break;
      }
      if (aux.copula) return { i, lemma: "be", tense: aux.tense ?? "present", person: 0, copula: true, neg, consumed };
      if (["have", "has", "had", "do", "does"].includes(w)) return { i, lemma: w === "had" ? "have" : w === "does" ? "do" : w === "has" ? "have" : w, tense: aux.tense ?? null, person: 0, copula: false, neg, consumed };
      continue;
    }
    if (w === "to" && enVerb(toks[i + 1]?.w || "")) continue;
    const v = enVerb(w);
    // "want to learn", "need to go": the modal is kept as a modifier, the infinitive is the predicate
    if (v && ["want", "need", "like", "try", "wish", "hope", "love"].includes(v.lemma) && toks[i + 1]?.w === "to" && enVerb(toks[i + 2]?.w || "")) {
      const v2 = enVerb(toks[i + 2].w)!;
      return { i: i + 2, lemma: v2.lemma, tense: v.tense, person: 0, copula: false, neg: false, consumed: [i, i + 1, i + 2], modal: v.lemma } as VerbHit & { modal: string };
    }
    if (v && !EN.pron.has(w)) {
      // "going to X" expresses future
      if (v.lemma === "go" && w === "going" && toks[i + 1]?.w === "to" && enVerb(toks[i + 2]?.w || "")) {
        const v2 = enVerb(toks[i + 2].w)!;
        return { i: i + 2, lemma: v2.lemma, tense: "future", person: 0, copula: false, neg: false, consumed: [i, i + 1, i + 2] };
      }
      return { i, lemma: v.lemma, tense: v.tense, person: 0, copula: false, neg: false, consumed: [i] };
    }
  }
  return null;
}

function findVerbPt(toks: Tok[], from: number, to: number): VerbHit | null {
  for (let i = from; i < to; i++) {
    const w = toks[i].w, prev = toks[i - 1]?.w || "";
    if ((PT.det.has(prev) || PT.poss.has(prev)) && !PT_VERBS.has(w)) continue;
    if ((PT.det.has(prev) || PT.poss.has(prev)) && PT.det.has(w)) continue;
    const v = PT_VERBS.get(w);
    if (!v) continue;
    if (PT.pron.has(w) && w !== "nos") continue;
    if (PT.prep.has(w) && !["e", "esta", "da", "como"].includes(w)) continue;
    if (w === "e" && !(toks[i + 1] && !PT_VERBS.has(toks[i + 1].w))) continue;
    if (w === "como" && i === 0) continue;
    if (w === "a" || w === "o") continue;
    // future periphrasis: ir + infinitive ("vou aprender")
    const next = toks[i + 1] ? PT_VERBS.get(toks[i + 1].w) : null;
    if (v.lemma === "ir" && next && toks[i + 1].w.endsWith("r")) return { i: i + 1, lemma: next.lemma, tense: "future", person: v.person, copula: PT_COPULA.has(next.lemma), neg: false, consumed: [i, i + 1] };
    // modal + infinitive keeps the modal's tense, the infinitive is the predicate
    if (["querer", "poder", "precisar", "saber"].includes(v.lemma) && next && toks[i + 1].w.endsWith("r")) {
      return { i: i + 1, lemma: next.lemma, tense: v.tense, person: v.person, copula: false, neg: false, consumed: [i, i + 1], modal: v.lemma } as VerbHit & { modal: string };
    }
    return { i, lemma: v.lemma, tense: v.tense, person: v.person, copula: PT_COPULA.has(v.lemma), neg: false, consumed: [i] };
  }
  return null;
}

/* -------- noun phrases -------- */
function nounPhrase(toks: Tok[], lang: Lang): Entity | null {
  const content: string[] = [], mods: string[] = [];
  for (const t of toks) {
    const w = t.w;
    if (lang === "en") {
      if (EN.det.has(w)) { t.used = true; continue; }
      if (EN.poss.has(w)) { mods.push(w); t.used = true; continue; }
      if (EN.pron.has(w)) { content.push(EN.pron.get(w)!); t.used = true; continue; }
      content.push(enNoun(t.raw)); t.used = true;
    } else {
      if (PT.det.has(w)) { t.used = true; continue; }
      if (PT.poss.has(w)) { mods.push(PT.poss.get(w)!); t.used = true; continue; }
      if (PT.pron.has(w)) { content.push(PT.pron.get(w)!); t.used = true; continue; }
      content.push(t.raw.length > 3 && /[^s]s$/.test(t.raw) && !/(es|is|us)$/.test(t.raw) ? t.raw.slice(0, -1) : t.raw); t.used = true;
    }
  }
  if (!content.length) return mods.length ? { head: mods[0], modifiers: mods.slice(1) } : null;
  // English puts modifiers before the head, Portuguese mostly after
  const head = lang === "en" ? content[content.length - 1] : content[0];
  const rest = lang === "en" ? content.slice(0, -1) : content.slice(1);
  return { head, modifiers: [...mods, ...rest] };
}

/* -------- clauses -------- */
function clause(toks: Tok[], lang: Lang, s: { tense: Tense | null; neg: boolean; q: boolean }, notes: string[]): { prop: Proposition; sub: Tok[] | null; ok: boolean } {
  const L = lang === "en" ? EN : PT;
  const isNeg = (w: string) => (lang === "en" ? EN.neg : PT.neg).has(w);
  const verb = lang === "en" ? findVerbEn(toks, 0, toks.length) : findVerbPt(toks, 0, toks.length);
  const predMods: string[] = [];
  let neg = false, tense: Tense | null = s.tense;

  // free floating words: negation, time words, wh words
  for (const t of toks) {
    if (isNeg(t.w)) { neg = true; t.used = true; continue; }
    if (L.time.has(t.w)) { const tt = L.time.get(t.w); if (tt) tense = tense ?? tt; predMods.push(t.raw); t.used = true; continue; }
    if (L.wh.has(t.w) && toks.indexOf(t) === 0) { t.used = true; continue; }
    if (lang === "en" && /ly$/.test(t.w) && t.w.length > 4 && !enVerb(t.w)) { predMods.push(t.raw); t.used = true; }
    if (lang === "pt" && /mente$/.test(t.w)) { predMods.push(t.raw); t.used = true; }
  }

  let lemma = lang === "en" ? "be" : "ser", vi = -1;
  if (verb) {
    verb.consumed.forEach((i) => (toks[i].used = true));
    lemma = verb.lemma; vi = verb.i; neg = neg || verb.neg; tense = tense ?? verb.tense;
    if ((verb as any).modal) predMods.push((verb as any).modal);
  } else notes.push("No verb found, read as a nominal statement.");
  const tenseFinal: Tense = tense ?? "present";

  // split around the verb
  const firstVerbTok = verb ? Math.min(...verb.consumed) : -1;
  const before = verb ? toks.slice(0, firstVerbTok) : toks;
  let after = verb ? toks.slice(vi + 1) : [];

  // subordinate clause after the verb ("that ...", "que ...")
  let sub: Tok[] | null = null;
  const si = after.findIndex((t) => (lang === "en" ? EN.sub : PT.sub).has(t.w));
  if (si >= 0 && after.length - si > 1 && (lang === "en" ? findVerbEn(after, si + 1, after.length) : findVerbPt(after, si + 1, after.length))) {
    after[si].used = true; sub = after.slice(si + 1); after = after.slice(0, si);
  }

  // prepositional relations
  const relations: Relation[] = [];
  const cut = (list: Tok[]) => {
    const out: Tok[][] = [[]];
    for (const t of list) {
      const prep = (lang === "en" ? EN.prep : PT.prep).get(t.w);
      const clitic = lang === "pt" && t.w === "nos" && toks[toks.indexOf(t) + 1] && PT_VERBS.has(toks[toks.indexOf(t) + 1].w);
      if (prep && !t.used && !clitic) { t.used = true; out.push([t]); } else if (!t.used) out[out.length - 1].push(t);
    }
    return out;
  };
  const bParts = cut(before), aParts = cut(after);
  for (const part of [...bParts.slice(1), ...aParts.slice(1)]) {
    const type = (lang === "en" ? EN.prep : PT.prep).get(part[0].w)!;
    const e = nounPhrase(part.slice(1), lang);
    if (e) relations.push({ type, entity: e });
  }

  // portuguese clitic pronouns before the verb are the patient ("eu te amo")
  let clitic: Entity | null = null;
  if (lang === "pt") {
    const last = bParts[0][bParts[0].length - 1];
    if (last && PT.clitic.has(last.w) && bParts[0].length > 1) { clitic = { head: PT.clitic.get(last.w)!, modifiers: [] }; last.used = true; bParts[0].pop(); }
  }
  let agent = nounPhrase(bParts[0], lang);
  let patient = clitic ?? nounPhrase(aParts[0], lang);
  if (clitic && aParts[0].length) { const extra = nounPhrase(aParts[0], lang); if (extra) relations.unshift({ type: "direction", entity: extra }); }
  if (!agent && lang === "pt" && verb && PT_PERSON[verb.person]) { agent = { head: PT_PERSON[verb.person], modifiers: [] }; notes.push("Subject inferred from the verb ending."); }
  if (!verb && agent && !patient) { patient = null; }
  // english questions put the subject after the auxiliary ("did you see the child?")
  if (lang === "en" && !agent && s.q && patient && EN.pron.has(patient.head) && verb) {
    const t = toks.find((x) => EN.pron.has(x.w) && toks.indexOf(x) < vi);
    if (t) agent = { head: EN.pron.get(t.w)!, modifiers: [] };
  }
  if (lang === "en" && !agent && verb) {
    const t = toks.slice(0, vi).find((x) => EN.pron.has(x.w));
    if (t) { agent = { head: EN.pron.get(t.w)!, modifiers: [] }; t.used = true; }
  }

  return {
    prop: { predicate: { lemma, tense: tenseFinal, negated: neg || s.neg, modifiers: predMods }, agent, patient, clause: null, relations },
    sub, ok: !!verb,
  };
}

export function parse(text: string, forced?: Lang): ParseResult {
  const clean = text.trim();
  if (!clean) throw new Error("Write a sentence to encode.");
  const lang = forced ?? detectLang(clean);
  const toks = tokenize(clean, lang);
  if (!toks.length) throw new Error("No words found in the input.");
  if (toks.length > 40) throw new Error("Keep it under 40 words. ORBIS encodes one or two short propositions at a time.");
  const L = lang === "en" ? EN : PT;
  const q = /\?\s*$/.test(clean) || L.wh.has(toks[0].w) || (lang === "en" && EN.aux.has(toks[0].w) && toks.length > 2);
  const notes: string[] = [];

  // coordination: split where both halves have a verb
  const groups: { toks: Tok[]; link: "and" | "but" }[] = [{ toks: [], link: "and" }];
  for (let i = 0; i < toks.length; i++) {
    const c = L.conj.get(toks[i].w);
    if (c && groups[groups.length - 1].toks.length) {
      const rest = toks.slice(i + 1);
      const hasVerb = (lang === "en" ? findVerbEn(rest, 0, rest.length) : findVerbPt(rest, 0, rest.length));
      const curHasVerb = (lang === "en" ? findVerbEn(groups[groups.length - 1].toks, 0, groups[groups.length - 1].toks.length) : findVerbPt(groups[groups.length - 1].toks, 0, groups[groups.length - 1].toks.length));
      if (hasVerb && curHasVerb && groups.length < 3) { toks[i].used = true; groups.push({ toks: [], link: c }); continue; }
      if (!hasVerb) { toks[i].used = true; continue; } // "the beginning and the end" stays one phrase
    }
    groups[groups.length - 1].toks.push(toks[i]);
  }

  const propositions: Proposition[] = [], links: Semantic["links"] = [];
  let ok = 0;
  groups.forEach((g, gi) => {
    const r = clause(g.toks, lang, { tense: null, neg: false, q }, notes);
    ok += r.ok ? 1 : 0;
    // carry the subject into coordinated clauses that lost it ("I came and saw")
    if (gi > 0 && !r.prop.agent && propositions[0].agent) r.prop.agent = { ...propositions[0].agent };
    propositions.push(r.prop);
    if (gi > 0) links.push(g.link);
    if (r.sub && propositions.length < 4) {
      const sr = clause(r.sub, lang, { tense: null, neg: false, q: false }, notes);
      r.prop.clause = propositions.length;
      propositions.push(sr.prop);
      links.push("nested");
    }
  });

  const used = toks.filter((t) => t.used).length;
  const ignored = toks.filter((t) => !t.used).map((t) => t.raw);
  const coverage = Math.round(Math.min(1, (used / toks.length) * (ok ? 1 : 0.7)) * 100) / 100;
  return { semantic: { mood: q ? "interrogative" : "declarative", propositions, links }, lang, coverage, ignored, notes };
}
