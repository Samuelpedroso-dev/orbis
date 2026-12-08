# Architecture

```
text ──▶ parser ──▶ semantic ──▶ grammar ──▶ renderer ──▶ SVG
                       │                                   │
                       └──────────▶ codec ◀────────────────┘
                                    (code, SVG metadata, JSON)
```

Each stage only knows the stage before it. The renderer never sees the text, and the codec never guesses.

## Modules

| Path | Role |
|---|---|
| `src/core/lexicon.ts` | Closed class words, prepositions, auxiliaries and verb forms for English and Portuguese. Portuguese conjugations are generated from infinitives, so tense and person come from morphology. |
| `src/core/parser.ts` | Rule based parser. Splits coordinated clauses, finds the main verb, builds noun phrases, relations, negation, tense, mood and one level of subordination. Reports a coverage score and the words it could not place. |
| `src/core/semantic.ts` | The schema (`Semantic`, `Proposition`, `Entity`, `Relation`) and its canonical JSON form, used for hashing and encoding. |
| `src/core/grammar.ts` | The symbolic grammar. Turns a `Semantic` into a `Layout`: strands, nodes with angles, roles, signatures and relation types, chords and the question opening. |
| `src/core/render.ts` | Pure string renderer from `Layout` to SVG. Bands with per point width, tapered tendrils, droplets, rim light, mode geometry. Seeded with Mulberry32, never `Math.random`. |
| `src/core/codec.ts` | `ORB1.payload.checksum` codes, decoding from code, SVG or JSON, and the JSON export with geometry. |
| `src/core/random.ts` | FNV 1a hash, integer mixing and the seeded generator. |
| `src/core/index.ts` | Public pipeline: `generate`, `svgFor`, `metrics`. |
| `src/ui/engine.ts` | Workspace UI, stage animation, analysis panel, export, decoding, zoom and history. |
| `src/ui/structure.ts` | The pinned orbit to graph scene. |
| `src/ui/archive.ts` | Archive gallery and filters. |
| `src/ui/io.ts` | Local storage, file saving and PNG rasterisation. |
| `src/motion.ts` | Lenis, the hero intro, idle motion, parallax and scroll choreography. |

## Determinism

The seed defaults to `fnv1a(canonical(semantic))`. Inside the renderer every random stream is derived with `mix(seed, …)` from the seed plus a stable key (the mode, the strand index, the lemma, the node index). Changing the seed changes the geometry, never the meaning. Changing the meaning changes the default seed.

## Motion

GSAP drives every timeline, ScrollTrigger drives the scroll scenes and Lenis gives inertia to the wheel. Only transform and opacity are animated, except a short blur on the glyph reveal. `prefers-reduced-motion` turns off Lenis, the intro, the idle loops and the scroll scenes, and the structure scene shows its final graph.

## Assets

`public/img` holds the hero background and glyph artwork from the design pack, converted to WebP. The panel texture and the film grain are bundled through the stylesheet. The full reference boards are not used on the page.
