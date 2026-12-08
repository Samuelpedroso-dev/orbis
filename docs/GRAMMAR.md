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

Superseded by the concept tree, see Version 2 below.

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

## Version 2, concept tree and twelve sectors

The grammar now places every role in one of twelve fixed sectors and draws every word from a concept tree. The full design, with references, is in [SISTEMA.md](SISTEMA.md).

| Sector | Function |
|---|---|
| 1 | Action |
| 2 | Agent |
| 3 | Patient |
| 4 | Time |
| 5 | Place |
| 6 | Path (direction, source) |
| 7 | Company |
| 8 | Instrument |
| 9 | Purpose |
| 10 | Possession |
| 11 | Topic |
| 12 | Link and mood (the question gap) |

Sector 1 is at the crown and the numbers run clockwise. Every strand, root, coordinated or nested, uses the same map.

A word resolves to a concept path `genus.difference.species` through `src/core/ontology.ts`. The genus picks the stroke family, which is the tendril count (2 to 5), the side of the curl and one of five tip forms. The difference picks the number of spurs (0 to 3) and their side. The species picks the length and the shape of the nucleus. A word that is not in the tree is drawn as a spelled word, a small plain nucleus with a hollow ring and one short tendril.

This replaces the earlier rule that took the tendril count from a hash of the word.

## Margin code and the picture reader

Every glyph carries a ring of small dots at its edge. Each dot is one bit. The ring is split into the same 12 sectors as the glyph, and each sector holds two cells per strand, with 16 bits per cell: present, genus (6 bits), difference (3), species (4), spelled (1) and parity (1). Sector 12 of the first strand holds the header, with tense, mood, negation and how strands join (none, and, but, nested). Three fiducial dots mark the rotation.

`readRaster(gray, size, lang)` takes a grayscale picture, finds the fiducial, samples every cell and returns the concepts, so a PNG or JPG of a glyph can be read without the code. It works on the whole, uncropped picture. In tests every concept in 8 sentences across the 4 modes was recovered (140 of 140), and a 700 pixel picture still reads.

Limits. The picture gives concept paths, roles, tense, negation and question. Exact surface wording that the tree does not hold (names, rare words) is shown as spelled and is not recoverable. The tree has 2176 concepts, about the 2034 species of Wilkins, though with far fewer word senses per concept. No human learning test has been done yet.
