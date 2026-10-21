import { createTimeline, E, prefersReducedMotion, rng, type Timeline } from "./motion/timeline";

type Mode = "landscape" | "portrait";

const STAGE = { landscape: { w: 1920, h: 1080 }, portrait: { w: 1080, h: 1800 } };

// Guion en segundos. El scroll recorre de 0 a END; la apertura ya se ve en 0.
const S = { origen: 2, ti: 8, myper: 15.5, stack: 26, proy: 32.5, next: 41 };
const END = S.next + 4.6;
const CHAPTERS = [S.origen, S.ti, S.myper, S.stack, S.proy, S.next];
// Momento en que cada pantalla ya terminó de entrar: es lo que ve quien pide menos movimiento.
const RESTS = [0, S.origen + 3.2, S.ti + 5.6, S.myper + 9.8, S.stack + 4.6, S.proy + 6.6, END];

const story = document.getElementById("trayectoria");
if (story) setup(story);

function setup(story: HTMLElement) {
  const pin = story.querySelector<HTMLElement>(".story-pin")!;
  const stage = story.querySelector<HTMLElement>(".story-stage")!;
  const bar = story.querySelector<HTMLElement>(".story-bar")!;
  const fill = story.querySelector<HTMLElement>(".story-progress i")!;
  const nav = document.querySelector<HTMLElement>(".nav-glass");
  const reduce = prefersReducedMotion();
  const tl = createTimeline(story);
  let mode: Mode | null = null;
  let cur = 0;
  let raf = 0;
  let last = 0;
  let near = false;

  function fit() {
    const width = pin.clientWidth;
    const height = pin.clientHeight;
    const next: Mode = width / height < 0.9 ? "portrait" : "landscape";
    const top = nav?.offsetHeight ?? 0;
    const room = height - top - bar.offsetHeight;
    const { w, h } = STAGE[next];
    const scale = Math.min(width / w, room / h);
    const x = (width - w * scale) / 2;
    const y = top + (room - h * scale) / 2;
    story.classList.toggle("is-portrait", next === "portrait");
    stage.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
    if (next !== mode) {
      mode = next;
      tl.reset();
      build(tl, mode, stage);
      tl.finalize();
    }
    tl.seek(cur);
  }

  const progress = () => {
    const rect = story.getBoundingClientRect();
    const span = rect.height - pin.clientHeight;
    return span > 0 ? Math.min(1, Math.max(0, -rect.top / span)) : 0;
  };

  const timeAt = (p: number) => (reduce ? RESTS[Math.min(RESTS.length - 1, Math.floor(p * RESTS.length))] : p * END);

  // El tiempo persigue al scroll con suavizado, así un scroll brusco no salta cuadros.
  function frame(now: number) {
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60;
    last = now;
    const p = progress();
    const target = timeAt(p);
    cur = reduce ? target : cur + (target - cur) * (1 - Math.exp(-dt * 6));
    if (Math.abs(target - cur) < 0.004) cur = target;
    tl.seek(cur);
    fill.style.transform = `scaleX(${p})`;
    if (cur !== target) {
      raf = requestAnimationFrame(frame);
    } else {
      raf = 0;
      last = 0;
    }
  }

  const wake = () => {
    if (!raf) raf = requestAnimationFrame(frame);
  };

  cur = timeAt(progress());
  fit();
  fill.style.transform = `scaleX(${progress()})`;

  new IntersectionObserver(([entry]) => {
    near = entry.isIntersecting;
    if (near) wake();
  }).observe(story);
  addEventListener("scroll", () => near && wake(), { passive: true });
  addEventListener("resize", fit);

  // Versión en video para verla de corrido (con música).
  const dialog = story.querySelector<HTMLDialogElement>("#story-video");
  const video = dialog?.querySelector("video");
  story.querySelector("[data-open-video]")?.addEventListener("click", () => {
    if (!dialog || !video) return;
    dialog.showModal();
    video.play().catch(() => {});
  });
  dialog?.addEventListener("close", () => video?.pause());
  dialog?.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
}

function build(tl: Timeline, mode: Mode, stage: HTMLElement) {
  const { tw, $$, hook } = tl;
  const portrait = mode === "portrait";
  const { w: width } = STAGE[mode];
  const pick = (...selectors: string[]) => selectors.flatMap((s) => $$(s));

  const scene = (sel: string, from: number, to?: number) => {
    tw(sel, from, 0, { opacity: [0, 1] }, E.linear);
    if (to !== undefined) tw(sel, to, 0, { opacity: 0 }, E.linear);
  };
  const commit = (scope: string, at: number) => {
    tw(`${scope} .commit`, at, 0.5, { opacity: [0, 1], x: [-24, 0] }, E.outCubic);
    tw(`${scope} .c-msg`, at + 0.25, 0.9, { chars: [0, 1] }, E.linear);
  };
  const titleIn = (scope: string, at: number) => tw(`${scope} .title .ln > span`, at, 1.1, { yp: [115, 0] }, E.outExpo, 0.1);
  const exitAll = (els: Element[], at: number, stagger = 0.04) =>
    tw(els, at, 0.45, { opacity: 0, y: -36 }, E.inCubic, stagger);

  // Fondo vivo
  const orbs = $$(".st-orb");
  hook((t) => {
    orbs[0].style.transform = `translate(${Math.sin(t * 0.21) * 90}px, ${Math.cos(t * 0.17) * 60}px)`;
    orbs[1].style.transform = `translate(${Math.cos(t * 0.19) * 110}px, ${Math.sin(t * 0.23) * 70}px)`;
    orbs[2].style.transform = `translate(${Math.sin(t * 0.13 + 1) * 160}px, ${Math.cos(t * 0.11) * 40}px)`;
  });

  // Barrido entre capítulos
  CHAPTERS.forEach((c) => tw(".scan", c - 0.45, 0.8, { x: [-300, width + 80] }, E.inOutCubic));

  // Indicador de capítulo
  const row = portrait ? 40 : 28;
  tw(".hud", S.origen - 0.2, 0.6, { opacity: [0, 1] }, E.outCubic);
  CHAPTERS.forEach((c, i) => {
    if (!i) return;
    tw(".hud-num .hud-list", c - 0.1, 0.6, { y: -row * i }, E.inOutCubic);
    tw(".hud-names .hud-list", c - 0.05, 0.6, { y: -row * i }, E.inOutCubic);
  });

  scene(".sc-open", -1, S.origen);
  scene(".sc-origen", S.origen, S.ti);
  scene(".sc-ti", S.ti, S.myper);
  scene(".sc-myper", S.myper, S.stack);
  scene(".sc-stack", S.stack, S.proy);
  scene(".sc-proy", S.proy, S.next);
  scene(".sc-next", S.next);

  // Apertura: visible desde el primer cuadro, se va con el primer barrido
  exitAll(pick(".sc-open .term-line", ".sc-open .title .ln", ".sc-open .sub", ".sc-open .hint"), S.origen - 0.6, 0.06);

  // 1 · Origen
  const o = S.origen;
  commit(".sc-origen", o + 0.2);
  titleIn(".sc-origen", o + 0.45);
  tw(".sc-origen .sub", o + 0.95, 0.8, { opacity: [0, 1], y: [20, 0] }, E.outCubic, 0.15);
  tw(".year-big", o + 0.7, 1.0, portrait ? { opacity: [0, 1], y: [60, 0] } : { opacity: [0, 1], x: [60, 0] }, E.outExpo);
  tw(".year-big .num", o + 1.1, 1.8, { num: [2021, 2024] }, E.inOutCubic);
  exitAll(pick(".sc-origen .commit", ".sc-origen .title .ln", ".sc-origen .sub", ".year-big"), S.ti - 0.6);

  // 2 · Primer paso en TI
  const a = S.ti;
  commit(".sc-ti", a + 0.2);
  titleIn(".sc-ti", a + 0.45);
  tw(".sc-ti .sub", a + 0.95, 0.8, { opacity: [0, 1], y: [20, 0] }, E.outCubic);
  tw(".sc-ti .hl-item", a + 1.3, 0.8, { opacity: [0, 1], x: [-30, 0] }, E.outCubic, 0.2);
  tw(".sheet", a + 0.8, 1.1, { opacity: [0, 1], y: [60, 0], scale: [0.96, 1] }, E.outExpo);
  buildSheet(tl, a + 2.0, portrait ? 6 : 8);
  exitAll(pick(".sc-ti .commit", ".sc-ti .title .ln", ".sc-ti .sub", ".sc-ti .hl-item", ".sheet"), S.myper - 0.6);

  // 3 · Backend .NET en Myper
  const m = S.myper;
  commit(".sc-myper", m + 0.2);
  titleIn(".sc-myper", m + 0.45);
  tw(".sc-myper .sub", m + 0.95, 0.8, { opacity: [0, 1], y: [20, 0] }, E.outCubic, 0.15);
  tw(".pillar", m + 1.7, 0.9, { opacity: [0, 1], y: [30, 0] }, E.outCubic, 0.16);
  tw(".pillar .bar i", m + 1.8, 1.0, { sx: [0, 1] }, E.outExpo, 0.16);
  tw(".pillar", m + 4.6, 0.45, { opacity: 0, y: -24 }, E.inCubic, 0.06);
  buildFlow(tl, m + 5.0, portrait);
  exitAll(pick(".sc-myper .commit", ".sc-myper .title .ln", ".sc-myper .sub", ".flow"), S.stack - 0.6);

  // 4 · Stack
  const k = S.stack;
  commit(".sc-stack", k + 0.2);
  titleIn(".sc-stack", k + 0.45);
  tw(".sc-stack .desc", k + 1.0, 0.9, { opacity: [0, 1], y: [20, 0] }, E.outCubic);
  tw(".cat-name", k + 1.0, 0.7, { opacity: [0, 1], x: [-20, 0] }, E.outCubic, 0.12);
  buildChips(tl, k + 1.3, portrait, stage);
  exitAll(pick(".sc-stack .commit", ".sc-stack .title .ln", ".sc-stack .desc", ".cat"), S.proy - 0.6);

  // 5 · Proyectos
  const p = S.proy;
  commit(".sc-proy", p + 0.2);
  titleIn(".sc-proy", p + 0.45);
  tw(".card", p + 0.9, 1.3, { opacity: [0, 1], y: [portrait ? 80 : 110, 0], rx: [18, 0] }, E.outExpo, 0.2);
  buildCards(tl, p + 1.8);
  exitAll(pick(".sc-proy .commit", ".sc-proy .title", ".card"), S.next - 0.6, 0.06);

  // 6 · Siguiente
  const n = S.next;
  commit(".sc-next", n + 0.2);
  tw(".sc-next .title .ln > span", n + 0.5, 1.3, { yp: [115, 0] }, E.outExpo, 0.14);
  tw(".sc-next .sub", n + 1.3, 0.9, { opacity: [0, 1], y: [20, 0] }, E.outCubic);

  buildTimeline(tl, portrait);
}

// Hoja de cálculo que se llena como si corriera la macro.
function buildSheet(tl: Timeline, at: number, count: number) {
  const { tw, $, $$ } = tl;
  const r = rng(7);
  const rows = $(".sheet-rows")!;
  rows.replaceChildren();
  for (let i = 0; i < count; i++) {
    const row = document.createElement("div");
    row.className = "row";
    row.innerHTML = `<i class="hl"></i><span class="id">EQ-${String(i + 1).padStart(2, "0")}</span><span><b style="width:${45 + r() * 50}%"></b></span><span><b style="width:${35 + r() * 55}%"></b></span><span class="st"><em>OK</em></span>`;
    rows.appendChild(row);
  }
  tw(".sheet-bar .macro i", at - 0.2, 0.3, { opacity: [0, 1] }, E.outCubic);
  tw(".sheet-bar .macro i", at + 3.2, 0.5, { opacity: 0 }, E.inOutCubic);
  $$(".sheet .row").forEach((row, i) => {
    const s = at + i * 0.36;
    tw($(".hl", row)!, s, 0.18, { opacity: [0, 1] }, E.outCubic);
    tw($(".hl", row)!, s + 0.35, 0.5, { opacity: 0 }, E.inOutCubic);
    tw($(".id", row)!, s, 0.3, { opacity: [0.25, 1] }, E.outCubic);
    tw($$("b", row), s + 0.05, 0.5, { sx: [0, 1] }, E.outExpo, 0.07);
    tw($("em", row)!, s + 0.25, 0.45, { opacity: [0, 1], scale: [0.6, 1] }, E.outBack);
  });
  tw(".sheet-foot", at + 3.2, 0.6, { opacity: [0, 1], x: [-16, 0] }, E.outCubic);
}

// Petición que recorre las capas de la API y vuelve con la respuesta.
// En horizontal viaja de izquierda a derecha; en vertical baja por las capas apiladas.
function buildFlow(tl: Timeline, at: number, portrait: boolean) {
  const { tw, $, $$ } = tl;
  const nodes = $$(".flow .node");
  const svg = $<SVGSVGElement>(".flow-lines")!;
  const [req, res] = $$<SVGPathElement>(".flow-lines path");
  const axis = portrait ? "y" : "x";
  let centers: number[];

  if (portrait) {
    const step = 124;
    nodes.forEach((node, i) => {
      node.style.left = "0px";
      node.style.top = `${i * step}px`;
    });
    centers = nodes.map((_, i) => i * step + 48);
    const bottom = centers[centers.length - 1];
    svg.setAttribute("width", "920");
    svg.setAttribute("height", String(bottom + 48));
    svg.setAttribute("viewBox", `0 0 920 ${bottom + 48}`);
    req.setAttribute("d", `M700 ${centers[0]} V${bottom}`);
    res.setAttribute("d", `M790 ${bottom} V${centers[0]}`);
  } else {
    nodes.forEach((node, i) => {
      node.style.left = `${i * 335}px`;
      node.style.top = "40px";
    });
    centers = nodes.map((_, i) => i * 335 + 130);
    svg.setAttribute("width", "1600");
    svg.setAttribute("height", "200");
    svg.setAttribute("viewBox", "0 0 1600 200");
    req.setAttribute("d", "M130 72 H1470");
    res.setAttribute("d", "M1470 108 H130");
  }

  const first = centers[0];
  const lastC = centers[centers.length - 1];
  tw(nodes, at, 0.9, { opacity: [0, 1], y: [30, 0] }, E.outExpo, 0.09);
  tw(req, at + 0.3, 1.0, { draw: [0, 1] }, E.inOutCubic);
  tw(res, at + 0.5, 1.0, { draw: [0, 1] }, E.inOutCubic);

  const req0 = at + 1.2;
  const reqD = 1.7;
  const res0 = req0 + reqD + 0.3;
  const resD = 1.3;
  tw(".packet.req", req0, reqD, { [axis]: [first, lastC] }, E.linear);
  tw(".packet.req", req0, 0.15, { opacity: [0, 1] }, E.linear);
  tw(".packet.req", req0 + reqD, 0.2, { opacity: 0 }, E.linear);
  if (!portrait) tw(".p-label.req", req0, reqD, { x: [first, lastC] }, E.linear);
  tw(".p-label.req", req0, 0.3, { opacity: [0, 1] }, E.linear);
  tw(".p-label.req", req0 + reqD - 0.1, 0.3, { opacity: 0 }, E.linear);
  centers.forEach((c, i) => {
    const hit = req0 + (reqD * (c - first)) / (lastC - first);
    const glow = $(".glow", nodes[i])!;
    tw(glow, hit - 0.08, 0.15, { opacity: [0, 1] }, E.outCubic);
    tw(glow, hit + 0.25, 0.7, { opacity: 0.18 }, E.inOutCubic);
  });

  tw(".packet.res", res0, resD, { [axis]: [lastC, first] }, E.linear);
  tw(".packet.res", res0, 0.15, { opacity: [0, 1] }, E.linear);
  tw(".packet.res", res0 + resD, 0.2, { opacity: 0 }, E.linear);
  if (!portrait) tw(".p-label.res", res0, resD, { x: [lastC, first] }, E.linear);
  tw(".p-label.res", res0, 0.3, { opacity: [0, 1] }, E.linear);
  tw(".p-label.res", res0 + resD - 0.1, 0.3, { opacity: portrait ? 1 : 0 }, E.linear);
  tw(".glow.ok", res0 - 0.2, 0.3, { opacity: [0, 1] }, E.outCubic);
  tw(".glow.ok", res0 + 0.6, 0.8, { opacity: 0.25 }, E.inOutCubic);
  tw($(".glow", nodes[0])!, res0 + resD - 0.08, 0.2, { opacity: 1 }, E.outCubic);
  tw($(".glow", nodes[0])!, res0 + resD + 0.3, 0.6, { opacity: 0.18 }, E.inOutCubic);
}

// Las tecnologías salen de un mismo punto y se ordenan por categoría.
function buildChips(tl: Timeline, at: number, portrait: boolean, stage: HTMLElement) {
  const { tw, $$ } = tl;
  const r = rng(42);
  const box = stage.getBoundingClientRect();
  const scale = box.width / stage.offsetWidth;
  const [ox0, oy0] = portrait ? [540, 1150] : [1300, 560];
  $$(".chip").forEach((chip, i) => {
    const b = chip.getBoundingClientRect();
    const cx = (b.left - box.left + b.width / 2) / scale;
    const cy = (b.top - box.top + b.height / 2) / scale;
    const ox = ox0 + (r() - 0.5) * 260;
    const oy = oy0 + (r() - 0.5) * 200;
    const s = at + i * 0.05;
    tw(chip, s, 1.1, { x: [ox - cx, 0], y: [oy - cy, 0] }, E.outExpo);
    tw(chip, s, 0.5, { opacity: [0, 1], scale: [0.5, 1] }, E.outCubic);
  });
}

function buildCards(tl: Timeline, at: number) {
  const { tw, $$ } = tl;
  tw(".layers div", at, 0.7, { opacity: [0, 1], x: [-30, 0] }, E.outExpo, 0.12);
  tw(".ticket", at + 0.2, 0.7, { opacity: [0, 1], x: [-30, 0] }, E.outExpo, 0.14);
  $$(".ticket").forEach((ticket, i) => {
    const [first, second] = $$(".st em", ticket);
    const flip = at + 1.8 + i * 0.6;
    tw(second, 0, 0, { opacity: [0, 0] }, E.linear);
    tw(first, flip, 0.35, { opacity: 0, y: -10 }, E.inCubic);
    tw(second, flip + 0.15, 0.45, { opacity: [0, 1], y: [10, 0] }, E.outCubic);
  });
  tw(".focus .ring", at + 0.3, 2.8, { draw: [0, 0.72] }, E.inOutCubic);
  tw(".focus .center", at + 0.4, 0.8, { opacity: [0, 1], scale: [0.8, 1] }, E.outExpo);
  tw(".bubble", at + 2.6, 0.8, { opacity: [0, 1], y: [24, 0], scale: [0.92, 1] }, E.outExpo);
}

// Línea de tiempo: la cámara y las barras son objetos que el motor anima.
function buildTimeline(tl: Timeline, portrait: boolean) {
  const { tw, $, $$, hook } = tl;
  const cam = { x: portrait ? 80 : 160, w: portrait ? 330 : 380 };
  const labelMin = portrait ? 80 : 140;
  const bars: Record<string, { el: HTMLElement; p: number; from: number; to: number }> = {};
  $$(".timeline [data-key]").forEach((el) => {
    bars[el.dataset.key!] = { el, p: 0, from: Number(el.dataset.from), to: Number(el.dataset.to) };
  });
  const X = (yr: number) => cam.x + (yr - 2021) * cam.w;

  // Origen: 2021–2024
  tw(".timeline", S.origen - 0.3, 0.9, { opacity: [0, 1], y: [30, 0] }, E.outExpo);
  tw(".tl-axis", S.origen - 0.3, 1.4, { sx: [0, 1] }, E.outExpo);
  tw(bars.cib, S.origen + 0.9, 1.8, { p: [0, 1] }, E.inOutCubic);
  // Primer paso en TI: 2025
  tw(cam, S.ti - 0.2, 1.4, { x: [cam.x, portrait ? -1020 : -370] }, E.inOutCubic);
  tw(bars.bd, S.ti + 1.0, 1.0, { p: [0, 1] }, E.inOutCubic);
  // Myper: 2026 hasta hoy
  tw(cam, S.myper - 0.2, 1.4, { x: portrait ? -1450 : -965 }, E.inOutCubic);
  tw(bars.my, S.myper + 1.0, 1.6, { p: [0, 1] }, E.inOutCubic);
  tw(".tl-node.now", S.myper + 2.4, 0.6, { opacity: [0, 1], scale: [0.4, 1] }, E.outBack);
  // Se oculta durante Stack y Proyectos
  tw(".timeline", S.stack - 0.5, 0.5, { opacity: 0, y: 30 }, E.inCubic);
  // Siguiente: toda la historia comprimida y el próximo paso (en vertical, solo desde 2025 para que se lea)
  tw(cam, S.next - 0.1, 0, portrait ? { x: -1020, w: 280 } : { x: 140, w: 235 }, E.linear);
  tw(".timeline", S.next + 1.6, 0.9, { opacity: [0, 1], y: [10, portrait ? -20 : -30] }, E.outExpo);
  tw(bars.dash, S.next + 2.2, 1.0, { p: [0, 1] }, E.inOutCubic);
  tw(".tl-node.se", 0, 0, { opacity: [0, 0] }, E.linear);
  tw(".tl-node.se", S.next + 3.0, 0.7, { opacity: 1, scale: [0.3, 1] }, E.outBack);

  const ticks = $$(".tl-tick").map((el) => ({ el, yr: Number(el.dataset.yr) }));
  const nodes = $$(".tl-node").map((el) => ({ el, yr: Number(el.dataset.yr) }));
  const axis = $(".tl-axis")!;
  hook(() => {
    axis.style.left = `${X(2020.6)}px`;
    axis.style.width = `${X(2027.75) - X(2020.6)}px`;
    for (const tk of ticks) tk.el.style.left = `${X(tk.yr)}px`;
    for (const nd of nodes) nd.el.style.left = `${X(nd.yr)}px`;
    for (const b of Object.values(bars)) {
      const left = X(b.from);
      const w = (b.to - b.from) * cam.w * b.p;
      b.el.style.left = `${left}px`;
      b.el.style.opacity = b.p > 0.001 ? "1" : "0";
      const fill = b.el.querySelector<HTMLElement>("b");
      if (!fill) {
        b.el.style.width = `${w}px`;
        continue;
      }
      fill.style.width = `${w}px`;
      // La etiqueta se queda en pantalla mientras su barra siga visible.
      const label = b.el.querySelector<HTMLElement>("span")!;
      const shift = Math.max(0, Math.min(labelMin - left, w - label.offsetWidth));
      label.style.transform = `translateX(${shift}px)`;
      label.style.opacity = left + w < labelMin / 2 ? "0" : "1";
    }
  });
}
