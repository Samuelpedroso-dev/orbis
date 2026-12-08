# ORBIS symbolic grammar, version 1

A glyph is a radial composition on a 1000 × 1000 plane around the centre (500, 500). The grammar decides where things go and what they carry. The renderer only decides how ink looks in each mode.

## Schema

```
Semantic     mood (declarative | interrogative), propositions[], links[]
Proposition  predicate { lemma, tense, negated, modifiers[] }, agent?, patient?, clause?, relations[]
Entity       head, modifiers[]
Relation     type, entity
```

`propositions[0]` is the root. Each further proposition is linked as `and`, `but` or `nested`. A nested proposition is the object of the proposition whose `clause` points to it.

Relation types: location, direction, source, accompaniment, possession, purpose, topic, instrument, time.

## Strands

| Proposition | Strand |
|---|---|
| Root | Full ring, radius 300 |
| Coordinated with `and` | Partial parallel strand outside the root |
| Coordinated with `but` | Partial parallel strand inside the root |
| Nested | Inner ring, radius about 168, tied to its host predicate by a filament |

A global rotation of up to ±0.35 rad comes from the seed. All angles below are relative to it, with 0 at the top.

## Roles

| Meaning | Position | Ink |
|---|---|---|
| Predicate | 0 rad (crown) | Largest node, tendrils both outward and inward, one long spike |
| Agent | −2.05 rad | Tendrils pushing outward |
| Patient | +2.05 rad | Tendrils pulling inward |
| Relation | π, spread by 1.1 rad when several | Smaller node, one to three beads toward the centre (type mod 3), hook side by type group |
| Modifier | 0.2 rad from its head, one step per modifier | Satellite droplet |
| Agent and patient together | | A filament across the interior |
| Predicate and each relation | | A filament across the interior |

## Word identity

The number of tendrils on a node is `2 + fnv1a(lemma) mod 4`. The same word always carries the same signature across glyphs.

## Proposition level marks

| Meaning | Mark |
|---|---|
| Past | Filled dot in the centre |
| Future | Ring in the centre |
| Present | Empty centre |
| Negation | A cut in the strand at 0.82 π from the predicate |
| Question | The root strand stays open |

## Modes

The modes change the drawing, not the grammar. NEXUS adds the role graph with a copper predicate. CHRONOS adds three time rings and lights the one that matches the tense. AETHER opens the root into one calligraphic stroke.

## Extending

New roles or relation types go in `semantic.ts`, get a position and weight in `grammar.ts`, and a mark in `render.ts`. Bump `SCHEMA_VERSION` when a change would alter the meaning of an existing code.
