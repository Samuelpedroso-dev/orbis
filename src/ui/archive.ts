/** Glyph archive: saved glyphs plus a curated set of labeled samples, filterable by mode. */
import gsap from "gsap";
import { MODES, generate, layout, render, seedHex, type Glyph, type Mode } from "../core";
import { glyphOf, type Saved } from "./io";

const SAMPLES: [string, Mode][] = [
  ["The beginning contains the end.", "ORBIS"],
  ["A language without borders.", "AETHER"],
  ["Eu quero aprender a sua língua", "ORBIS"],
  ["The river remembers the mountain", "NEXUS"],
  ["Did you see the light yesterday?", "CHRONOS"],
  ["Nós não vamos esquecer o caminho", "AETHER"],
  ["I know that the circle never ends", "NEXUS"],
  ["Ela escreveu uma carta para o irmão e ele respondeu", "ORBIS"],
  ["Time will open the door", "CHRONOS"],
];

export function initArchive(load: (g: Glyph) => void, history: () => Saved[]) {
  let filter: Mode | "ALL" = "ALL";
  const filters = document.getElementById("filters")!, gallery = document.getElementById("gallery")!;
  (["ALL", ...MODES] as const).forEach((m) => {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = m === "ALL" ? "All" : m; b.setAttribute("aria-pressed", String(m === filter));
    b.onclick = () => { filter = m; [...filters.children].forEach((x) => x.setAttribute("aria-pressed", String(x === b))); draw(true); };
    filters.appendChild(b);
  });
  const samples = SAMPLES.map(([t, m]) => generate(t, m).glyph);

  function draw(animate = false) {
    const saved = history().filter((h) => h.saved).map((h) => ({ g: glyphOf(h), tag: "Saved" }));
    const items = [...saved, ...samples.map((g) => ({ g, tag: "Sample" }))].filter((x) => filter === "ALL" || x.g.mode === filter);
    gallery.innerHTML = "";
    document.getElementById("galleryEmpty")!.hidden = items.length > 0;
    items.forEach(({ g, tag }, i) => {
      const card = document.createElement("button");
      card.type = "button"; card.className = "card"; card.setAttribute("aria-label", `Open the ${g.mode} glyph for ${g.input} in the engine`);
      card.innerHTML = `<div class="card-art">${render(layout(g.semantic, g.mode, g.seed, g.lang), { texture: false, id: "c" + i })}</div>
        <span class="card-tag${tag === "Saved" ? " saved" : ""}">${tag}</span><span class="card-open">Open →</span>
        <div class="card-meta"><q></q><span><b>${g.mode}</b><i>${seedHex(g.seed)}</i></span></div>`;
      card.querySelector("q")!.textContent = g.input;
      card.onclick = () => { load(g); document.getElementById("engine")!.scrollIntoView({ behavior: "smooth" }); };
      gallery.appendChild(card);
    });
    if (animate && !matchMedia("(prefers-reduced-motion: reduce)").matches) gsap.from(gallery.children, { opacity: 0, x: 18, duration: 0.6, stagger: 0.05, ease: "power2.out" });
  }
  draw();
  return { refresh: () => draw() };
}
