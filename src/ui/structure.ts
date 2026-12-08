/** The structure scene: nodes sitting on an orbit unfold into the semantic graph as you scroll. */
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { generate, svgFor } from "../core";

const NS = "http://www.w3.org/2000/svg";
const C = 400, R = 250;
const polar = (deg: number, r = R) => [C + r * Math.cos((deg * Math.PI) / 180), C + r * Math.sin((deg * Math.PI) / 180)];

type N = { id: string; label: string; sub: string; ring: number[]; tree: number[]; accent?: boolean; size: number };
const NODES: N[] = [
  { id: "prop", label: "Proposition", sub: "strand", ring: [C, C], tree: [400, 110], size: 7 },
  { id: "pred", label: "contain", sub: "predicate", ring: polar(-90), tree: [400, 300], accent: true, size: 8 },
  { id: "agent", label: "beginning", sub: "agent", ring: polar(-207), tree: [200, 480], size: 6 },
  { id: "patient", label: "end", sub: "patient", ring: polar(27), tree: [600, 480], size: 6 },
  { id: "tense", label: "present", sub: "tense", ring: [C, C + 36], tree: [300, 660], size: 4.5 },
  { id: "mood", label: "declarative", sub: "mood", ring: polar(90, R + 40), tree: [500, 660], size: 4.5 },
];
const EDGES = [["prop", "pred"], ["pred", "agent"], ["pred", "patient"], ["prop", "tense"], ["prop", "mood"], ["agent", "patient"]];

export function initStructure(reduced: boolean) {
  const glyphHost = document.getElementById("structGlyph")!;
  glyphHost.innerHTML = svgFor(generate("The beginning contains the end.", "ORBIS").glyph, { id: "struct", texture: false });
  const svg = document.getElementById("graph")!, gE = document.getElementById("gEdges")!, gN = document.getElementById("gNodes")!;
  const el = (tag: string, a: Record<string, string | number>, p: Element) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, String(a[k])); p.appendChild(e); return e; };
  const pos: Record<string, { x: number; y: number }> = {};
  const nodeEls: Record<string, SVGGElement> = {};
  NODES.forEach((n) => {
    pos[n.id] = { x: n.ring[0], y: n.ring[1] };
    const g = el("g", { class: "gn", transform: `translate(${n.ring[0]} ${n.ring[1]})` }, gN) as SVGGElement;
    el("circle", { r: n.size * 2.4, fill: "none", stroke: "#D9D6CE", "stroke-opacity": 0.35 }, g);
    el("circle", { r: n.size, fill: n.accent ? "#C66B52" : "#E8E4DC" }, g);
    const t = el("text", { y: n.id === "prop" ? -30 : 34, "text-anchor": "middle", "font-size": 11, fill: "#E8E4DC", class: "gl" }, g);
    t.textContent = n.label.toUpperCase();
    const s = el("text", { y: n.id === "prop" ? -16 : 50, "text-anchor": "middle", "font-size": 9, fill: "#7f7b74", class: "gl" }, g);
    s.textContent = n.sub.toUpperCase();
    nodeEls[n.id] = g;
  });
  const lines = EDGES.map(([a, b]) => el("line", { "stroke-width": a === "agent" ? 0.8 : 1, "stroke-dasharray": a === "agent" ? "3 6" : "none" }, gE) as SVGLineElement);
  const sync = () => {
    EDGES.forEach(([a, b], i) => { lines[i].setAttribute("x1", String(pos[a].x)); lines[i].setAttribute("y1", String(pos[a].y)); lines[i].setAttribute("x2", String(pos[b].x)); lines[i].setAttribute("y2", String(pos[b].y)); });
    NODES.forEach((n) => nodeEls[n.id].setAttribute("transform", `translate(${pos[n.id].x.toFixed(1)} ${pos[n.id].y.toFixed(1)})`));
  };
  sync();
  const steps = [...document.querySelectorAll("#structSteps li")];
  const setStep = (k: number) => steps.forEach((li, i) => li.classList.toggle("on", i === k));

  if (reduced) {
    NODES.forEach((n) => (pos[n.id] = { x: n.tree[0], y: n.tree[1] })); sync();
    gsap.set(".g-ring,.g-ring2", { opacity: 0.15 }); gsap.set(glyphHost, { opacity: 0.12 }); setStep(2); return;
  }
  gsap.set(gE, { opacity: 0 });
  gsap.set(".gl", { opacity: 0 });
  const tl = gsap.timeline({ defaults: { ease: "power2.inOut" }, onUpdate: sync });
  tl.fromTo(glyphHost, { opacity: 0, scale: 0.94 }, { opacity: 1, scale: 1, duration: 0.9 }, 0)
    .fromTo(".g-ring", { attr: { r: 40 }, opacity: 0 }, { attr: { r: R }, opacity: 1, duration: 1 })
    .fromTo(".g-ring2", { attr: { r: 60 }, opacity: 0 }, { attr: { r: R + 40 }, opacity: 1, duration: 1 }, "<")
    .from(gN.children, { opacity: 0, scale: 0, transformOrigin: "50% 50%", duration: 0.6, stagger: 0.08 }, 0.4)
    .to(".gl", { opacity: 1, duration: 0.5, stagger: 0.03 }, 1.1)
    .addLabel("roles", 1.6)
    .to(gE, { opacity: 1, duration: 0.6 }, "roles")
    .addLabel("graph", 2.6);
  NODES.forEach((n) => tl.to(pos[n.id], { x: n.tree[0], y: n.tree[1], duration: 1.4 }, "graph"));
  tl.to(glyphHost, { opacity: 0.1, scale: 1.12, duration: 1.4 }, "graph")
    .to(".g-ring", { attr: { r: 330 }, opacity: 0.08, duration: 1.4 }, "graph").to(".g-ring2", { attr: { r: 380 }, opacity: 0, duration: 1.4 }, "graph")
    .to({}, { duration: 0.9 });

  const wide = matchMedia("(min-width: 901px)").matches;
  ScrollTrigger.create({
    trigger: "#structure", start: "top top", end: wide ? "+=170%" : "+=120%", pin: "#structurePin", scrub: 0.8, animation: tl,
    onUpdate: (st) => setStep(st.progress < 0.36 ? 0 : st.progress < 0.62 ? 1 : 2),
  });
  void svg;
}
