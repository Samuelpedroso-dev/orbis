import { ScrollTrigger } from "gsap/ScrollTrigger";
import { heroIdle, heroIntro, initScroll, reduced, scrollScenes } from "./motion";
import { initEngine } from "./ui/engine";
import { initArchive } from "./ui/archive";
import { initStructure } from "./ui/structure";
import { initDust } from "./ui/dust";
import { generate, svgFor } from "./core";

document.getElementById("heroGlyph")!.innerHTML = svgFor(generate("The beginning contains the end.", "ORBIS").glyph, { id: "hero" });
initDust(document.getElementById("dust") as HTMLCanvasElement, document.getElementById("heroArt")!, reduced);
initScroll();
heroIntro();
heroIdle();
initStructure(reduced);
const engine = initEngine();
const archive = initArchive((g) => engine.load(g, "Opened from the archive."), () => engine.history());
engine.onHistory(() => archive.refresh());
scrollScenes();

// images and fonts change heights, so measure again once they land
addEventListener("load", () => ScrollTrigger.refresh());
document.fonts?.ready.then(() => ScrollTrigger.refresh());
