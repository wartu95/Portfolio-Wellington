// Motor de animación portado de video/carrera.html: todo depende de t, sin relojes.
// El mismo guion sirve para reproducir en tiempo real (hero) o al ritmo del scroll (trayectoria).

export type Ease = (p: number) => number;

export const E = {
  linear: (p: number) => p,
  outCubic: (p: number) => 1 - Math.pow(1 - p, 3),
  outExpo: (p: number) => (p === 1 ? 1 : 1 - Math.pow(2, -10 * p)),
  inCubic: (p: number) => p * p * p,
  inOutCubic: (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2),
  outBack: (p: number) => 1 + 2.2 * Math.pow(p - 1, 3) + 1.2 * Math.pow(p - 1, 2),
} satisfies Record<string, Ease>;

type Value = number | [number, number];
type Props = Partial<Record<string, Value>>;
// Además de elementos, se pueden animar objetos planos (una cámara, una barra) que lee un hook.
type Target = string | Element | Element[] | Record<string, any>;

interface Key {
  s: number;
  d: number;
  a: number | null;
  b: number;
  e: Ease;
}

const DEF: Record<string, number> = {
  opacity: 1, x: 0, y: 0, yp: 0, scale: 1, sx: 1, sy: 1, rx: 0, rot: 0, reveal: 1, blur: 0, draw: 1, chars: 1,
};

export function createTimeline(root: ParentNode = document) {
  const tracks = new Map<object, Map<string, Key[]>>();
  const hooks: ((t: number) => void)[] = [];
  const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = root) => r.querySelector<T>(s);
  const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = root) => [...r.querySelectorAll<T>(s)];

  function tw(target: Target, start: number, dur: number, props: Props, ease: Ease = E.outExpo, stagger = 0) {
    const els = typeof target === "string" ? $$(target) : Array.isArray(target) ? target : [target];
    (els as object[]).forEach((el, i) => {
      if (!el) return;
      let m = tracks.get(el);
      if (!m) tracks.set(el, (m = new Map()));
      for (const [k, v] of Object.entries(props)) {
        if (v === undefined) continue;
        const [a, b] = Array.isArray(v) ? v : [null, v];
        if (!m.has(k)) m.set(k, []);
        m.get(k)!.push({ s: start + i * stagger, d: dur, a, b, e: ease });
      }
    });
  }

  // Un tween sin valor inicial arranca donde terminó el anterior.
  function finalize() {
    for (const [el, m] of tracks) {
      for (const [k, arr] of m) {
        arr.sort((p, q) => p.s - q.s);
        arr.forEach((t, i) => {
          if (t.a !== null) return;
          const own = el instanceof Element ? undefined : (el as Record<string, number>)[k];
          t.a = i ? arr[i - 1].b : (own ?? DEF[k] ?? 0);
        });
      }
    }
  }

  function valAt(arr: Key[], t: number) {
    if (t < arr[0].s) return arr[0].a!;
    let cur = arr[0];
    for (const k of arr) {
      if (k.s <= t) cur = k;
      else break;
    }
    const p = cur.d > 0 ? Math.min(1, (t - cur.s) / cur.d) : 1;
    return cur.a! + (cur.b - cur.a!) * cur.e(p);
  }

  function apply(el: object, m: Map<string, Key[]>, t: number) {
    const v: Record<string, number> = {};
    for (const [k, arr] of m) v[k] = valAt(arr, t);
    if (!(el instanceof Element)) return Object.assign(el, v);
    const style = (el as HTMLElement).style;
    const tf: string[] = [];
    if ("x" in v || "y" in v) tf.push(`translate3d(${v.x ?? 0}px,${v.y ?? 0}px,0)`);
    if ("yp" in v) tf.push(`translateY(${v.yp}%)`);
    if ("rx" in v) tf.push(`rotateX(${v.rx}deg)`);
    if ("rot" in v) tf.push(`rotate(${v.rot}deg)`);
    if ("scale" in v) tf.push(`scale(${v.scale})`);
    if ("sx" in v) tf.push(`scaleX(${v.sx})`);
    if ("sy" in v) tf.push(`scaleY(${v.sy})`);
    if (tf.length) style.transform = tf.join(" ");
    if ("opacity" in v) style.opacity = String(v.opacity);
    if ("reveal" in v) style.clipPath = v.reveal >= 1 ? "none" : `inset(-20% ${(1 - v.reveal) * 100}% -20% -2%)`;
    if ("blur" in v) style.filter = v.blur > 0.05 ? `blur(${v.blur}px)` : "none";
    if ("draw" in v) style.strokeDashoffset = String(1 - v.draw);
    if ("chars" in v) {
      const s = (el as HTMLElement).dataset.text ?? "";
      el.textContent = s.slice(0, Math.round(v.chars * s.length));
    }
    if ("num" in v) el.textContent = String(Math.round(v.num));
  }

  function seek(t: number) {
    for (const [el, m] of tracks) apply(el, m, t);
    for (const h of hooks) h(t);
  }

  // Deja los elementos como estaban para poder reconstruir el guion (p. ej. al girar el móvil).
  function reset() {
    for (const el of tracks.keys()) {
      if (!(el instanceof Element)) continue;
      const style = (el as HTMLElement).style;
      style.transform = style.opacity = style.clipPath = style.filter = style.strokeDashoffset = "";
      const text = (el as HTMLElement).dataset.text;
      if (text !== undefined) el.textContent = text;
    }
    tracks.clear();
    hooks.length = 0;
  }

  return { tw, finalize, seek, reset, hook: (fn: (t: number) => void) => hooks.push(fn), $, $$ };
}

export type Timeline = ReturnType<typeof createTimeline>;

// Generador determinista para que cada reproducción sea idéntica.
export function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let r = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
