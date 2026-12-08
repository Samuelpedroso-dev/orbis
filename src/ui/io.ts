/** Saved glyphs and file output. Storage can be missing or full, so every call is guarded. */
import { decode, type Glyph, type Mode } from "../core";

export interface Saved { code: string; created: number; saved: boolean }
const KEY = "orbis.history.v1";

export function loadHistory(): Saved[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(list) ? list.filter((x) => { try { decode(x.code); return true; } catch { return false; } }) : [];
  } catch { return []; }
}
export function saveHistory(list: Saved[]) {
  try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, 60))); } catch { /* storage unavailable */ }
}
export function pushHistory(list: Saved[], code: string, saved = false): Saved[] {
  const old = list.find((x) => x.code === code);
  const rest = list.filter((x) => x.code !== code);
  const next = [{ code, created: Date.now(), saved: saved || !!old?.saved }, ...rest];
  saveHistory(next);
  return next;
}
export const glyphOf = (s: Saved): Glyph => decode(s.code);
export const modeOf = (s: Saved): Mode => decode(s.code).mode;

/** Saves a file. Uses the host's download capability when the page runs inside Claude. */
export async function saveFile(name: string, data: Blob): Promise<boolean> {
  const host = (window as any).claude;
  if (host?.use) {
    try {
      const dl = await host.use("downloads");
      if (dl) { await dl.save({ filename: name, data }); return true; }
    } catch { /* fall back to a link */ }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(data);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  return true;
}

export async function copyText(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
}

/** Rasterises an SVG string to a PNG blob. */
export function svgToPng(svg: string, size = 2048): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = c.height = size;
      const g = c.getContext("2d")!;
      g.drawImage(img, 0, 0, size, size);
      c.toBlob((b) => (b ? resolve(b) : reject(new Error("PNG export failed."))), "image/png");
    };
    img.onerror = () => reject(new Error("PNG export failed."));
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg.replace("<svg ", `<svg width="${size}" height="${size}" `));
  });
}
