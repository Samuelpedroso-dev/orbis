# ORBIS

**A language without borders.** An experimental system for encoding meaning into form.

ORBIS turns a short English or Portuguese sentence into an original circular ink glyph. The sentence is parsed into an explicit semantic structure, a small symbolic grammar turns that structure into a radial composition, and a seeded renderer draws it as genuine vector ink. Every glyph carries its own structure, so it can be decoded back exactly.

The visual atmosphere is inspired by the film Arrival (2016). ORBIS does not reproduce its alien script and does not decode any unknown language.

## Run it

```bash
npm install
npm run dev      # local server
npm test         # unit tests for the engine
npm run build    # static site in dist/
```

The build is a static site with relative paths, so `dist/` works on GitHub Pages or any static host. A workflow in `.github/workflows/deploy.yml` publishes it to Pages on every push to `main`.

No paid API and no external AI service are used. Everything runs in the browser.

## What is on the page

1. **Discover.** Cinematic hero with the glyph artwork, orbital guides that draw in and rotate slowly, a line by line headline reveal and a small pointer parallax.
2. **Structure.** A pinned scroll scene where the orbit of a real glyph unfolds into its semantic graph.
3. **Encode.** The working engine. Text input, language, four rendering modes, options, seed control, symbol analysis, semantic tree, encoding, SVG PNG and JSON export, decoding from a code or a file, history and saving.
4. **Research.** The five layers of the method and an honest list of limitations.
5. **Explore.** Archive of saved glyphs and labeled samples, filterable by mode, each one opens in the engine.
6. **Documentation.** The grammar table, the modes and the code format.

## Rendering modes

| Mode | What it draws |
|---|---|
| ORBIS | Organic ink, full splash, rim light |
| NEXUS | The same structure with its semantic graph drawn over it |
| AETHER | One open calligraphic stroke, sparse tendrils |
| CHRONOS | Time rings, the lit copper ring marks the tense |

## Guarantees

* The same semantic structure, mode and seed always produce the same SVG, byte for byte.
* The default seed is a hash of the semantic structure, so the same meaning gives the same glyph.
* SVG export is real vector output, with the encoded structure in its `<metadata>`.
* JSON export includes schema version, original input, language, semantic representation, mode, seed, geometry and the code.
* Decoding a code, an exported SVG or an exported JSON returns exactly the stored structure. A damaged code is rejected by its checksum.

These guarantees are covered by `tests/core.test.ts`.

## Limitations

* The parser is rule based. It handles short declarative sentences and questions, one main verb per clause, one level of "that / que" subordination and up to three coordinated clauses. Passive voice, relative clauses, idioms and long sentences are not understood.
* Confidence is the share of words placed in the structure. It is not a probability that the meaning is right.
* Lemmas stay in the source language. ORBIS encodes structure, it does not translate.
* ORBIS cannot infer the meaning of a glyph it did not produce.

## Documentation

* [Architecture](docs/ARCHITECTURE.md)
* [Symbolic grammar](docs/GRAMMAR.md)

## Credits

Design direction, asset pack and concept by Samuel Pedroso. Built with TypeScript, Vite, GSAP, ScrollTrigger and Lenis.
