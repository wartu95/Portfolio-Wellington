import { createTimeline, E, prefersReducedMotion, type Timeline } from "./motion/timeline";

// Línea a la altura de la pantalla donde un commit pasa a ser el actual.
const FOCUS = 0.62;
// Las vías del flujo van del primer al último nodo: 4 saltos de 56px de alto + 12px de separación.
const FLOW_SPAN = 4 * 68;

const journey = document.getElementById("trayectoria");
if (journey) setup(journey);

function setup(root: HTMLElement) {
  const steps = [...root.querySelectorAll<HTMLElement>(".step")];
  const log = root.querySelector<HTMLElement>(".journey-log")!;
  const track = root.querySelector<HTMLElement>(".log-track")!;
  const fill = root.querySelector<HTMLElement>(".log-fill")!;
  const reduce = prefersReducedMotion();

  // Cada commit tiene su propio guion y arranca escondido hasta que le toca.
  const players = steps.map((step) => {
    const tl = createTimeline(step);
    const end = buildStep(tl);
    tl.finalize();
    if (!reduce) tl.seek(0);
    return { tl, end, played: reduce };
  });

  const play = (index: number) => {
    const player = players[index];
    if (!player || player.played) return;
    player.played = true;
    const start = performance.now();
    const loop = (now: number) => {
      const t = (now - start) / 1000;
      player.tl.seek(Math.min(t, player.end));
      if (t < player.end) requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  };

  // La vía va del punto del primer commit al del último.
  const layoutTrack = () => {
    const base = log.getBoundingClientRect();
    const dots = steps.map((step) => step.querySelector(".step-dot")!.getBoundingClientRect());
    const center = (r: DOMRect) => r.top + r.height / 2 - base.top;
    const top = center(dots[0]);
    track.style.top = `${top}px`;
    track.style.height = `${center(dots[dots.length - 1]) - top}px`;
  };

  let queued = false;
  const update = () => {
    queued = false;
    const line = innerHeight * FOCUS;
    let active = -1;
    steps.forEach((step, i) => {
      if (step.getBoundingClientRect().top <= line) active = i;
    });
    steps.forEach((step, i) => {
      step.classList.toggle("is-active", i === active);
      step.classList.toggle("is-done", i < active);
    });
    if (active >= 0) play(active);
    const rail = track.getBoundingClientRect();
    const progress = rail.height > 0 ? Math.min(1, Math.max(0, (line - rail.top) / rail.height)) : 0;
    fill.style.transform = `scaleY(${progress})`;
  };
  const queue = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  };

  layoutTrack();
  update();
  new ResizeObserver(() => {
    layoutTrack();
    queue();
  }).observe(log);
  addEventListener("scroll", queue, { passive: true });
  addEventListener("resize", queue);

  // Versión en video, opcional, para verla de corrido con música.
  const dialog = root.querySelector<HTMLDialogElement>("#story-video");
  const video = dialog?.querySelector("video");
  root.querySelector("[data-open-video]")?.addEventListener("click", () => {
    if (!dialog || !video) return;
    dialog.showModal();
    video.play().catch(() => {});
  });
  dialog?.addEventListener("close", () => video?.pause());
  dialog?.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
}

// Entrada común de un commit y la animación de su visual. Devuelve cuánto dura.
function buildStep(tl: Timeline): number {
  const { tw, $, $$ } = tl;
  tw(".step-dot", 0, 0.5, { opacity: [0, 1], scale: [0.4, 1] }, E.outBack);
  tw(".commit", 0.05, 0.5, { opacity: [0, 1], x: [-16, 0] }, E.outCubic);
  tw(".c-msg", 0.25, 0.8, { chars: [0, 1] }, E.linear);
  tw(".step-title .ln > span", 0.45, 1.0, { yp: [115, 0] }, E.outExpo, 0.1);
  const details = [".step-meta", ".step-text", ".step-points li", ".step-tags li"].flatMap((s) => $$(s));
  tw(details, 0.9, 0.7, { opacity: [0, 1], y: [18, 0] }, E.outCubic, 0.08);

  let end = 1.0 + details.length * 0.08 + 0.7;
  if ($(".vis-years")) end = Math.max(end, buildYears(tl, 0.6));
  if ($(".vis-sheet")) end = Math.max(end, buildSheet(tl, 0.6));
  if ($(".vis-flow")) end = Math.max(end, buildFlow(tl, 0.7));
  return end;
}

// 2021 → 2024 en el número grande, como en el video.
function buildYears(tl: Timeline, at: number) {
  const { tw } = tl;
  tw(".vis-years", at, 1.0, { opacity: [0, 1], y: [30, 0] }, E.outExpo);
  tw(".yr-num", at + 0.3, 1.6, { num: [2021, 2024] }, E.inOutCubic);
  tw(".yr-range", at + 0.9, 0.7, { opacity: [0, 1], y: [12, 0] }, E.outCubic);
  return at + 1.9;
}

// La macro recorre la hoja fila por fila y genera el reporte.
function buildSheet(tl: Timeline, at: number) {
  const { tw, $, $$ } = tl;
  tw(".vis-sheet", at, 1.0, { opacity: [0, 1], y: [40, 0], scale: [0.97, 1] }, E.outExpo);
  const s0 = at + 0.9;
  const rows = $$(".sheet-row");
  tw(".macro i", s0 - 0.2, 0.3, { opacity: [0, 1] }, E.outCubic);
  rows.forEach((row, i) => {
    const s = s0 + i * 0.28;
    tw($(".hl", row)!, s, 0.18, { opacity: [0, 1] }, E.outCubic);
    tw($(".hl", row)!, s + 0.3, 0.45, { opacity: 0 }, E.inOutCubic);
    tw($(".id", row)!, s, 0.3, { opacity: [0.25, 1] }, E.outCubic);
    tw($$("b", row), s + 0.05, 0.5, { sx: [0, 1] }, E.outExpo, 0.07);
    tw($("em", row)!, s + 0.2, 0.45, { opacity: [0, 1], scale: [0.6, 1] }, E.outBack);
  });
  const done = s0 + rows.length * 0.28 + 0.2;
  tw(".macro i", done, 0.5, { opacity: 0 }, E.inOutCubic);
  tw(".sheet-foot", done, 0.5, { opacity: [0, 1], x: [-12, 0] }, E.outCubic);
  return done + 0.5;
}

// GET baja por las capas hasta SQL Server y la respuesta 200 OK vuelve al cliente.
function buildFlow(tl: Timeline, at: number) {
  const { tw, $, $$ } = tl;
  const nodes = $$(".node");
  tw(nodes, at, 0.8, { opacity: [0, 1], x: [-20, 0] }, E.outExpo, 0.08);
  tw(".lane.req", at + 0.4, 0.9, { sy: [0, 1] }, E.inOutCubic);
  tw(".lane.res", at + 0.6, 0.9, { sy: [0, 1] }, E.inOutCubic);

  const req0 = at + 1.3;
  const reqD = 1.5;
  tw(".p-label.res", 0, 0, { opacity: [0, 0] }, E.linear);
  tw(".p-label.req", req0, 0.25, { opacity: [0, 1] }, E.linear);
  tw(".packet.req", req0, 0.15, { opacity: [0, 1] }, E.linear);
  tw(".packet.req", req0, reqD, { y: [0, FLOW_SPAN] }, E.linear);
  tw(".packet.req", req0 + reqD, 0.2, { opacity: 0 }, E.linear);
  nodes.forEach((node, i) => {
    const hit = req0 + (reqD * i) / (nodes.length - 1);
    const glow = $(".glow", node)!;
    tw(glow, 0, 0, { opacity: [0, 0] }, E.linear);
    tw(glow, hit - 0.06, 0.15, { opacity: 1 }, E.outCubic);
    tw(glow, hit + 0.25, 0.6, { opacity: 0.18 }, E.inOutCubic);
  });

  const res0 = req0 + reqD + 0.3;
  const resD = 1.1;
  tw(".p-label.req", res0 - 0.1, 0.25, { opacity: 0 }, E.linear);
  tw(".p-label.res", res0, 0.3, { opacity: 1 }, E.linear);
  tw(".packet.res", res0, 0.15, { opacity: [0, 1] }, E.linear);
  tw(".packet.res", res0, resD, { y: [FLOW_SPAN, 0] }, E.linear);
  tw(".packet.res", res0 + resD, 0.2, { opacity: 0 }, E.linear);
  const client = $(".glow", nodes[0])!;
  tw(client, res0 + resD - 0.06, 0.2, { opacity: 1 }, E.outCubic);
  tw(client, res0 + resD + 0.3, 0.6, { opacity: 0.18 }, E.inOutCubic);
  return res0 + resD + 0.9;
}
