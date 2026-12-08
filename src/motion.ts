/** Page choreography. GSAP with ScrollTrigger, Lenis for inertia. Everything here is skipped under reduced motion. */
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger);
export const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const fine = matchMedia("(pointer: fine)").matches;
const $ = (s: string) => document.querySelector(s) as HTMLElement;

export function initScroll() {
  let lenis: Lenis | null = null;
  if (!reduced) {
    lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 0.9 });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis!.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  // anchor links glide, and the mobile menu closes
  document.addEventListener("click", (e) => {
    const a = (e.target as HTMLElement).closest('a[href^="#"]') as HTMLAnchorElement | null;
    if (!a) return;
    const target = document.querySelector(a.getAttribute("href")!);
    if (!target) return;
    e.preventDefault();
    $("#nav").classList.remove("open"); $("#menuBtn").setAttribute("aria-expanded", "false");
    if (lenis) lenis.scrollTo(target as HTMLElement, { duration: 1.6, easing: (t) => 1 - Math.pow(1 - t, 4) });
    else target.scrollIntoView();
  });
  $("#menuBtn").onclick = () => { const open = $("#nav").classList.toggle("open"); $("#menuBtn").setAttribute("aria-expanded", String(open)); };
  return lenis;
}

export function heroIntro() {
  const draws = gsap.utils.toArray<SVGGeometryElement>("#orbit .draw").filter((p) => !p.getAttribute("stroke-dasharray"));
  const dashed = gsap.utils.toArray<SVGGeometryElement>("#orbit .draw").filter((p) => p.getAttribute("stroke-dasharray"));
  const root = document.documentElement;
  // drop the css guard and build the from tweens in the same task, so nothing paints in between
  root.classList.remove("intro");
  if (reduced) return;
  draws.forEach((p) => { const l = p.getTotalLength(); gsap.set(p, { strokeDasharray: l, strokeDashoffset: l }); });
  const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
  tl.from(".hero-bg", { opacity: 0, scale: 1.06, duration: 1.6, ease: "power2.out" }, 0)
    .from(".grain", { opacity: 0, duration: 1.2 }, 0.1)
    .from("#nav", { opacity: 0, y: -10, duration: 0.9 }, 0.2)
    .to(draws, { strokeDashoffset: 0, duration: 1.5, stagger: 0.07, ease: "power2.inOut" }, 0.3)
    .from(dashed, { opacity: 0, duration: 1.2 }, 0.5)
    .from("#orbit .nodes circle, #orbit .core, #sats", { opacity: 0, scale: 0, transformOrigin: "50% 50%", duration: 0.6, stagger: 0.05 }, 0.9)
    .from(".hero-glow", { opacity: 0, duration: 1.6 }, 0.5)
    .from("#heroGlyph", { opacity: 0, scale: 0.94, filter: "blur(14px)", duration: 1.6, clearProps: "filter" }, 0.6)
    .from(".flare", { opacity: 0, scale: 0.3, duration: 0.9 }, 1.5)
    .from("#headline .line > span", { yPercent: 112, duration: 1.1, stagger: 0.12, ease: "power4.out" }, 1.05)
    .from("#lede", { opacity: 0, y: 12, duration: 0.8 }, 1.5)
    .from("#ctas > *", { opacity: 0, y: 12, duration: 0.7, stagger: 0.08 }, 1.65)
    .from(".rail, .sections > a, .scroll-hint", { opacity: 0, y: 10, duration: 0.7, stagger: 0.05 }, 1.8)
    .from(".sections-line", { scaleX: 0, transformOrigin: "left", duration: 1, ease: "power2.inOut" }, 1.7)
    .to("#status i", { boxShadow: "0 0 0 9px rgba(143,207,159,0)", duration: 1.1, ease: "power2.out" }, 2.3)
    .fromTo("#status i", { opacity: 0.4 }, { opacity: 1, duration: 0.4 }, 2.3);
  return tl;
}

export function heroIdle() {
  const orbit = document.getElementById("orbit") as unknown as SVGSVGElement;
  if (reduced) { orbit.pauseAnimations?.(); return; }
  gsap.to("#orbitRot", { rotation: 360, svgOrigin: "600 600", duration: 120, repeat: -1, ease: "none" });
  gsap.to("#heroGlyph", { x: 1.5, y: -1.5, duration: 7, repeat: -1, yoyo: true, ease: "sine.inOut" });
  gsap.to("#heroGlyph", { opacity: 0.93, duration: 5.5, repeat: -1, yoyo: true, ease: "sine.inOut", delay: 3 });
  gsap.to(".flare", { opacity: 0.75, scale: 0.92, duration: 4, repeat: -1, yoyo: true, ease: "sine.inOut", delay: 3 });
  if (!fine) return;
  // tiny pointer parallax: at most 5px for the ink, 3px for the guides
  const gx = gsap.quickTo("#heroGlyph", "xPercent", { duration: 1.2, ease: "power3.out" });
  const gy = gsap.quickTo("#heroGlyph", "yPercent", { duration: 1.2, ease: "power3.out" });
  const ox = gsap.quickTo("#orbit", "x", { duration: 1.4, ease: "power3.out" });
  const oy = gsap.quickTo("#orbit", "y", { duration: 1.4, ease: "power3.out" });
  const art = document.getElementById("heroArt")!;
  document.getElementById("discover")!.addEventListener("pointermove", (e) => {
    const nx = e.clientX / innerWidth - 0.5, ny = e.clientY / innerHeight - 0.5, w = art.clientWidth || 800;
    gx((nx * 10 / w) * 100); gy((ny * 10 / w) * 100); ox(-nx * 6); oy(-ny * 6);
  });
}

export function scrollScenes() {
  // nav turns solid after the first scroll
  ScrollTrigger.create({ start: 40, onToggle: (st) => $("#nav").classList.toggle("solid", st.isActive) });
  // nav link and the hero progress follow the section in view
  const ids = ["discover", "structure", "engine", "explore"];
  const steps = gsap.utils.toArray<HTMLElement>(".sections a");
  ids.forEach((id, i) => ScrollTrigger.create({
    trigger: "#" + id, start: "top 55%", end: "bottom 55%",
    onToggle: (st) => { if (!st.isActive) return; steps.forEach((s, k) => s.classList.toggle("on", k === i)); gsap.to("#progress", { width: (i + 1) * 25 + "%", duration: 0.6, ease: "power2.out" }); gsap.to("#progressDot", { left: (i + 1) * 25 + "%", duration: 0.6, ease: "power2.out" }); },
  }));
  document.querySelectorAll<HTMLAnchorElement>("[data-nav]").forEach((a) => ScrollTrigger.create({
    trigger: a.getAttribute("href")!, start: "top 50%", end: "bottom 50%", onToggle: (st) => a.classList.toggle("on", st.isActive),
  }));
  if (reduced) return;
  // hero: copy leaves, glyph stays dominant
  gsap.timeline({ scrollTrigger: { trigger: "#discover", start: "top top", end: "bottom top", scrub: 0.6 } })
    .to(".hero-copy", { y: -90, opacity: 0, ease: "none" }, 0)
    .to(".hero-art", { scale: 1.08, yPercent: -46, ease: "none" }, 0)
    .to(".hero-bg", { yPercent: 8, ease: "none" }, 0)
    .to(".rail", { opacity: 0, ease: "none" }, 0)
    .to("#railFill", { height: "100%", ease: "none" }, 0);
  // engine: panels arrive from opposite sides, the stage stays centred
  gsap.timeline({ scrollTrigger: { trigger: "#workspace", start: "top 82%", once: true }, defaults: { duration: 1.1, ease: "power3.out" } })
    .from("#panelLeft", { x: -48, opacity: 0 }, 0)
    .from("#panelRight", { x: 48, opacity: 0 }, 0.08)
    .from("#stage", { opacity: 0, scale: 0.985 }, 0.15)
    .from("#historyBar", { y: 24, opacity: 0 }, 0.35);
  gsap.from(".engine-head > *", { scrollTrigger: { trigger: ".engine-head", start: "top 85%", once: true }, y: 24, opacity: 0, duration: 1, stagger: 0.08, ease: "power3.out" });
  // research
  gsap.from(".research .h2, .research-lede", { scrollTrigger: { trigger: ".research", start: "top 70%", once: true }, y: 28, opacity: 0, duration: 1.1, stagger: 0.1, ease: "power3.out" });
  gsap.from("#method li", { scrollTrigger: { trigger: "#method", start: "top 80%", once: true }, y: 26, opacity: 0, duration: 0.9, stagger: 0.1, ease: "power3.out" });
  gsap.from("#method", { scrollTrigger: { trigger: "#method", start: "top 85%", once: true }, borderTopColor: "rgba(232,228,220,0)", duration: 1.4 });
  gsap.from("#limits > *", { scrollTrigger: { trigger: "#limits", start: "top 85%", once: true }, y: 20, opacity: 0, duration: 0.9, stagger: 0.12, ease: "power3.out" });
  // explore: cards drift in sideways, one after another
  ScrollTrigger.batch(".card", { start: "top 92%", once: true, onEnter: (els) => gsap.from(els, { opacity: 0, x: 22, duration: 0.9, stagger: 0.08, ease: "power3.out" }) });
  gsap.from(".explore-head > *", { scrollTrigger: { trigger: ".explore", start: "top 75%", once: true }, y: 24, opacity: 0, duration: 1, stagger: 0.1, ease: "power3.out" });
  // docs and footer resolve quietly
  gsap.from(".docs-table > div", { scrollTrigger: { trigger: ".docs-table", start: "top 85%", once: true }, opacity: 0, y: 10, duration: 0.6, stagger: 0.04 });
  gsap.from(".docs .h2, .docs-side > *", { scrollTrigger: { trigger: ".docs", start: "top 75%", once: true }, opacity: 0, y: 18, duration: 0.9, stagger: 0.06 });
}
