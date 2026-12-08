/** The engine workspace: input, modes, options, the stage, analysis, export and history. */
import gsap from "gsap";
import { readRaster, readingText, nodeCount, read, conceptCoverage, MODES, decodeAny, defaultSeed, encode, generate, layout, metrics, parse, render, seedHex, svgFor, toJSON, type Glyph, type Lang, type Mode } from "../core";
import { parseSeed } from "../core/random";
import { copyText, glyphOf, loadHistory, pushHistory, saveFile, saveHistory, svgToPng, type Saved } from "./io";

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

const MODE_ICON: Record<Mode, string> = {
  ORBIS: '<circle cx="20" cy="20" r="12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-dasharray="52 4 8 3"/><path d="M20 6v-3M30 11l3-3M9 30l-3 3" stroke="currentColor" stroke-width="1.6"/><circle cx="20" cy="20" r="16" fill="none" stroke="currentColor" stroke-opacity=".3" stroke-width=".7"/>',
  NEXUS: '<circle cx="20" cy="20" r="12" fill="none" stroke="currentColor" stroke-opacity=".5"/><path d="M20 8L10 26L30 26Z M20 8L20 32" fill="none" stroke="currentColor" stroke-width=".9"/><circle cx="20" cy="8" r="2.2" fill="#B25A42"/><circle cx="10" cy="26" r="1.8" fill="currentColor"/><circle cx="30" cy="26" r="1.8" fill="currentColor"/>',
  AETHER: '<path d="M30 12A12 12 0 1 0 31 25" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M28 9c3-3 5-3 7-2" fill="none" stroke="currentColor" stroke-width=".9"/>',
  CHRONOS: '<circle cx="20" cy="20" r="8" fill="none" stroke="currentColor" stroke-opacity=".5" stroke-dasharray="1.5 2.5"/><circle cx="20" cy="20" r="12" fill="none" stroke="#B25A42" stroke-width="1.2"/><circle cx="20" cy="20" r="16" fill="none" stroke="currentColor" stroke-opacity=".4" stroke-dasharray="1.5 2.5"/><path d="M20 20V11M20 20l6 3" stroke="currentColor" stroke-width="1"/>',
};

export interface EngineApi { load(g: Glyph, from?: string): void; current(): Glyph | null; onHistory(fn: (list: Saved[]) => void): void; history(): Saved[]; }

export function initEngine(): EngineApi {
  let mode: Mode = "ORBIS", seedLocked = false, cur: Glyph | null = null, coverage = 1, zoom = 1, pan = { x: 0, y: 0 };
  let history = loadHistory(), histPage = 0;
  const listeners: ((l: Saved[]) => void)[] = [];
  const input = $<HTMLTextAreaElement>("input"), seedIn = $<HTMLInputElement>("seed");

  /* ----- modes ----- */
  const modesEl = $("modes");
  MODES.forEach((m) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "mode"; b.setAttribute("role", "radio"); b.dataset.mode = m;
    b.innerHTML = `<svg viewBox="0 0 40 40" aria-hidden="true">${MODE_ICON[m]}</svg>${m}`;
    b.onclick = () => { setMode(m); run(); };
    modesEl.appendChild(b);
  });
  function setMode(m: Mode) {
    mode = m;
    [...modesEl.children].forEach((b) => { const on = (b as HTMLElement).dataset.mode === m; b.setAttribute("aria-checked", String(on)); (b as HTMLElement).tabIndex = on ? 0 : -1; });
  }
  modesEl.addEventListener("keydown", (e) => {
    const i = MODES.indexOf(mode), d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!d) return;
    e.preventDefault(); setMode(MODES[(i + d + 4) % 4]); (modesEl.querySelector('[aria-checked="true"]') as HTMLElement).focus(); run();
  });
  setMode("ORBIS");

  /* ----- input ----- */
  const count = () => ($("count").textContent = `${input.value.length} / 240`);
  input.addEventListener("input", count);
  input.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); run(); } });
  $("generate").onclick = () => run();
  ["optFid", "optSem"].forEach((id) => $(id).addEventListener("change", () => cur && show(cur, false)));
  seedIn.addEventListener("change", () => {
    const s = parseSeed(seedIn.value);
    if (s === null) { state("Seed must be up to eight hexadecimal digits, like #7f3a9e2c.", true); return; }
    seedLocked = true; $("seedState").textContent = "custom"; run();
  });
  seedIn.addEventListener("keydown", (e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); });
  $("reseed").onclick = () => { seedLocked = true; seedIn.value = seedHex((Math.random() * 2 ** 32) >>> 0); $("seedState").textContent = "custom"; run(); };
  $("autoseed").onclick = () => { seedLocked = false; $("seedState").textContent = "auto"; run(); };

  /* ----- stage state ----- */
  function state(msg: string, err = false, title = err ? "Could not encode" : "") {
    const el = $("stageState");
    el.innerHTML = msg ? (title ? `<b>${esc(title)}</b>` : "") + esc(msg) : "";
    el.classList.toggle("on", !!msg); el.classList.toggle("err", err);
  }

  /* ----- generate ----- */
  function run() {
    const text = input.value.trim();
    if (!text) { state("Write a short sentence, for example “The beginning contains the end.”", false, "Empty input"); return; }
    const langSel = ($<HTMLSelectElement>("lang")).value as Lang | "auto";
    try {
      const res = generate(text, mode, { lang: langSel === "auto" ? undefined : langSel, seed: seedLocked ? parseSeed(seedIn.value) ?? undefined : undefined });
      coverage = res.parsed.coverage;
      state("");
      const notes = [...res.parsed.notes];
      if (res.parsed.ignored.length) notes.push("Not placed: " + res.parsed.ignored.join(", ") + ".");
      if (res.parsed.coverage < 0.6) notes.push("Low coverage. Shorter sentences with one verb read best.");
      $("parseNote").textContent = notes.join(" ");
      show(res.glyph, true);
      history = pushHistory(history, res.code);
      renderHistory(); listeners.forEach((f) => f(history));
    } catch (e: any) {
      state(e?.message || "Something went wrong while encoding.", true);
    }
  }

  function show(g: Glyph, animate: boolean) {
    cur = g;
    const fid = ($<HTMLInputElement>("optFid")).checked, sem = ($<HTMLInputElement>("optSem")).checked;
    const svg = render(layout(g.semantic, g.mode, g.seed, g.lang), { texture: fid, labels: sem, id: "main", meta: encode(g) });
    const host = $("glyph"), old = host.firstElementChild as SVGElement | null;
    const anim = animate && ($<HTMLInputElement>("optAnim")).checked && !reduced();
    const put = () => {
      host.innerHTML = svg;
      const s = host.querySelector("svg")!;
      if (!fid) s.querySelector(".o-light")?.setAttribute("opacity", ".55");
      s.setAttribute("aria-label", `Glyph for ${g.input}`);
      if (!anim) return;
      const light = s.querySelector(".o-light"), geo = s.querySelector(".o-geo"), labels = s.querySelector(".o-labels");
      const start = gsap.utils.random(0, 360, 1, true)();
      host.style.setProperty("--a", "0deg");
      host.style.setProperty("--s", start + "deg");
      host.classList.add("sweep");
      gsap.timeline({ onComplete: () => host.classList.remove("sweep") })
        .fromTo(host, { scale: 0.94, filter: "blur(10px)", opacity: 0.2 }, { scale: 1, filter: "blur(0px)", opacity: 1, duration: 1.6, ease: "power3.out", clearProps: "filter" }, 0)
        .fromTo(host, { "--a": "0deg" }, { "--a": "380deg", duration: 1.8, ease: "power2.inOut" }, 0)
        .from([light, geo, labels], { opacity: 0, duration: 1, stagger: 0.15, ease: "power1.out" }, 1.2);
    };
    if (old && anim) gsap.to(old, { opacity: 0, scale: 1.03, filter: "blur(6px)", duration: 0.35, ease: "power1.in", transformOrigin: "50% 50%", onComplete: put });
    else put();
    if (!seedLocked) seedIn.value = seedHex(g.seed);
    analysis(g);
    $("glyph").dataset.mode = g.mode;
    $("stageMeta").innerHTML = `<b>${g.mode}</b> · seed ${seedHex(g.seed)} · ${m0(g)} nodes`;
  }

  const m0 = (g: Glyph) => nodeCount(g.semantic);

  function analysis(g: Glyph) {
    const code = encode(g), m = metrics(g.semantic, coverage, code);
    $("mStructure").textContent = m.structure;
    $("mConfidence").textContent = m.confidence.toFixed(2);
    $("mEntropy").textContent = m.entropy.toFixed(2) + " bits";
    $("mSeed").textContent = seedHex(g.seed);
    $("thumb").innerHTML = render(layout(g.semantic, g.mode, g.seed, g.lang), { texture: false, id: "thumb" });
    $("code").textContent = code;
    // semantic tree
    const ent = (e: { head: string; modifiers: string[] } | null) => (e ? `<b>${esc(e.head)}</b>${e.modifiers.length ? ` <span class="k">(${e.modifiers.map(esc).join(", ")})</span>` : ""}` : "<span class=k>none</span>");
    const html = g.semantic.propositions.map((p, i) => {
      const link = i === 0 ? (g.semantic.mood === "interrogative" ? "Question" : "Proposition") : g.semantic.links[i - 1] === "nested" ? "Nested clause" : `Coordinated (${g.semantic.links[i - 1]})`;
      return `<li class="p"><b>${link}</b><ul>
        <li><span class="k">Subject</span> ${ent(p.agent)}</li>
        <li><span class="k">Predicate</span> <b>${esc(p.predicate.lemma)}</b> <span class="k">${p.predicate.tense}</span>${p.predicate.negated ? ' <span class="neg">negated</span>' : ""}${p.predicate.modifiers.length ? ` <span class="k">(${p.predicate.modifiers.map(esc).join(", ")})</span>` : ""}</li>
        <li><span class="k">Object</span> ${p.clause !== null ? "<b>clause " + (p.clause + 1) + "</b>" : ent(p.patient)}</li>
        ${p.relations.map((r) => `<li><span class="k">${r.type}</span> ${ent(r.entity)}</li>`).join("")}
      </ul></li>`;
    }).join("");
    $("tree").innerHTML = html;
    const other = g.lang === "en" ? "pt" : "en", mine = read(g, g.lang), alt = read(g, other);
    $("sectors").innerHTML = mine.filter((r) => r.role !== "modifier").map((r, i) => `<li><span class="k">${r.sector} · ${esc(r.sectorName)}</span> <b>${esc(r.word)}</b> <span class="k">${esc(alt.filter((x) => x.role !== "modifier")[i]?.word ?? "")}</span>${r.spelled ? ' <span class="neg">spelled</span>' : r.genus ? ` <span class="k">${esc(r.genus)}</span>` : ""}</li>`).join("");
    $("sectorNote").textContent = `${Math.round(conceptCoverage(g) * 100)}% of the words are in the concept tree. The rest are drawn as spelled words with a hollow ring.`;
    const chips = new Set<string>();
    g.semantic.propositions.forEach((p) => { chips.add(p.predicate.tense === "present" ? "Temporal · present" : `Temporal · ${p.predicate.tense}`); p.relations.forEach((r) => chips.add(r.type)); if (p.predicate.negated) chips.add("Negation"); });
    if (g.semantic.links.includes("nested")) chips.add("Embedding");
    if (g.semantic.links.some((l) => l !== "nested")) chips.add("Coordination");
    chips.add(g.semantic.mood === "interrogative" ? "Interrogative" : "Declarative");
    $("chips").innerHTML = [...chips].map((c) => `<span class="chip">${esc(c)}</span>`).join("");
  }

  /* ----- load an existing glyph (from history, archive or decoding) ----- */
  function load(g: Glyph, from = "") {
    input.value = g.input; count();
    ($<HTMLSelectElement>("lang")).value = g.lang;
    setMode(g.mode);
    seedLocked = g.seed !== defaultSeed(g.semantic);
    seedIn.value = seedHex(g.seed); $("seedState").textContent = seedLocked ? "custom" : "auto";
    try { coverage = parse(g.input, g.lang).coverage; } catch { coverage = 1; }
    $("parseNote").textContent = from ? `${from} The structure below is exactly what the glyph stored.` : "";
    state("");
    show(g, true);
  }

  /* ----- decode ----- */
  const doDecode = (text: string) => {
    try { const g = decodeAny(text); load(g, "Decoded."); history = pushHistory(history, encode(g)); renderHistory(); listeners.forEach((f) => f(history)); }
    catch (e: any) { state(e?.message || "This could not be decoded.", true, "Could not decode"); }
  };
  $("decodeBtn").onclick = () => doDecode(($<HTMLTextAreaElement>("decodeIn")).value);
  const isImage = (f: File) => /^image\/(png|jpe?g|webp)$/.test(f.type);
  const readImage = async (f: File) => {
    try {
      const bmp = await createImageBitmap(f); const N = 1000;
      const cv = document.createElement("canvas"); cv.width = N; cv.height = N;
      const cx = cv.getContext("2d")!; cx.fillStyle = "#fff"; cx.fillRect(0, 0, N, N);
      const k = Math.min(N / bmp.width, N / bmp.height); cx.drawImage(bmp, (N - bmp.width * k) / 2, (N - bmp.height * k) / 2, bmp.width * k, bmp.height * k);
      const px = cx.getImageData(0, 0, N, N).data, g = new Uint8Array(N * N);
      for (let i = 0; i < g.length; i++) g[i] = (px[i * 4] * 0.3 + px[i * 4 + 1] * 0.59 + px[i * 4 + 2] * 0.11) | 0;
      const lang: Lang = (cur?.lang as Lang) || "en";
      const r = readRaster(g, N, lang);
      if (!r.ok) { state("The margin code was not found. Use a full, uncropped picture of the glyph.", true, "Could not read"); return; }
      state(readingText(r, lang), false, "Read from the picture");
    } catch { state("This picture could not be read.", true, "Could not read"); }
  };
  $<HTMLInputElement>("decodeFile").addEventListener("change", async (e) => {
    const f = (e.target as HTMLInputElement).files?.[0]; if (!f) return;
    if (isImage(f)) await readImage(f); else doDecode(await f.text());
    (e.target as HTMLInputElement).value = "";
  });
  const stage = $("stage");
  stage.addEventListener("dragover", (e) => e.preventDefault());
  stage.addEventListener("drop", async (e) => { e.preventDefault(); const f = e.dataTransfer?.files?.[0]; if (f) { if (isImage(f)) await readImage(f); else doDecode(await f.text()); } });

  /* ----- export ----- */
  const confirm = (t: string) => { const c = $("confirm"); c.textContent = t; c.classList.add("on"); clearTimeout((confirm as any).t); (confirm as any).t = setTimeout(() => c.classList.remove("on"), 1800); };
  document.querySelectorAll<HTMLButtonElement>("[data-export]").forEach((b) => b.onclick = async () => {
    if (!cur) return;
    const name = `orbis-${cur.mode.toLowerCase()}-${seedHex(cur.seed).slice(1)}`;
    const svg = svgFor(cur, { background: true, labels: ($<HTMLInputElement>("optSem")).checked, id: "x" });
    try {
      if (b.dataset.export === "svg") { await saveFile(name + ".svg", new Blob([svg], { type: "image/svg+xml" })); confirm("SVG saved"); }
      if (b.dataset.export === "png") { await saveFile(name + ".png", await svgToPng(svg)); confirm("PNG saved"); }
      if (b.dataset.export === "json") { const m = metrics(cur.semantic, coverage, encode(cur)); await saveFile(name + ".json", new Blob([JSON.stringify(toJSON(cur, { coverage, metrics: m }), null, 2)], { type: "application/json" })); confirm("JSON saved"); }
      if (b.dataset.export === "code") confirm((await copyText(encode(cur))) ? "Code copied" : "Select the code to copy");
    } catch (e: any) { confirm(e?.message || "Export failed"); }
  });

  /* ----- zoom and pan ----- */
  const applyZoom = () => { gsap.to($("glyphWrap"), { scale: zoom, x: pan.x, y: pan.y, duration: 0.35, ease: "power2.out" }); $("zoomVal").textContent = Math.round(zoom * 100) + "%"; };
  $("zoomIn").onclick = () => { zoom = Math.min(3, +(zoom + 0.25).toFixed(2)); applyZoom(); };
  $("zoomOut").onclick = () => { zoom = Math.max(0.5, +(zoom - 0.25).toFixed(2)); applyZoom(); };
  $("zoomFit").onclick = () => { zoom = 1; pan = { x: 0, y: 0 }; applyZoom(); };
  let drag: { x: number; y: number; px: number; py: number } | null = null;
  const wrap = $("glyphWrap");
  wrap.addEventListener("pointerdown", (e) => { if (zoom <= 1) return; drag = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y }; wrap.setPointerCapture(e.pointerId); });
  wrap.addEventListener("pointermove", (e) => { if (!drag) return; pan = { x: drag.px + e.clientX - drag.x, y: drag.py + e.clientY - drag.y }; gsap.set(wrap, { x: pan.x, y: pan.y }); });
  wrap.addEventListener("pointerup", () => (drag = null));

  /* ----- history ----- */
  const PER = () => Math.max(4, Math.floor(($("histTrack").clientWidth || 600) / 76));
  function renderHistory() {
    const track = $("histTrack");
    $("histCount").textContent = String(history.length).padStart(2, "0");
    if (!history.length) { track.innerHTML = '<span class="hist-empty">Generated glyphs appear here.</span>'; $("histPage").textContent = "0 / 0"; return; }
    const per = PER(), pages = Math.max(1, Math.ceil(history.length / per));
    histPage = Math.min(histPage, pages - 1);
    track.innerHTML = "";
    history.slice(histPage * per, histPage * per + per).forEach((h, i) => {
      const g = glyphOf(h), b = document.createElement("button");
      b.type = "button"; b.className = "hist-item" + (cur && encode(cur) === h.code ? " on" : "");
      b.title = `${g.mode} · ${g.input}`; b.setAttribute("aria-label", `Load ${g.mode} glyph for ${g.input}`);
      b.innerHTML = render(layout(g.semantic, g.mode, g.seed, g.lang), { texture: false, id: "h" + i });
      b.onclick = () => { load(g); renderHistory(); };
      track.appendChild(b);
    });
    $("histPage").textContent = `${histPage + 1} / ${pages}`;
  }
  $("histPrev").onclick = () => { histPage = Math.max(0, histPage - 1); renderHistory(); };
  $("histNext").onclick = () => { histPage++; renderHistory(); };
  $("saveGlyph").onclick = () => {
    if (!cur) return;
    history = pushHistory(history, encode(cur), true);
    saveHistory(history); renderHistory(); listeners.forEach((f) => f(history)); confirm("Saved to archive");
  };
  addEventListener("resize", () => renderHistory());

  // first glyph
  count();
  try {
    const first = generate(input.value, mode);
    coverage = first.parsed.coverage;
    show(first.glyph, false);
    if (!history.length) history = pushHistory(history, first.code);
  } catch { /* the stage shows its empty state */ }
  renderHistory();

  return { load: (g, from) => load(g, from), current: () => cur, onHistory: (fn) => listeners.push(fn), history: () => history };
}
