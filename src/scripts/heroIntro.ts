import { createTimeline, E, prefersReducedMotion } from "./motion/timeline";

// Intro del hero: el git log de la carrera se escribe y da paso al nombre, como abre el video.
const hero = document.getElementById("hero");

if (hero) {
  const tl = createTimeline(hero);
  const { tw, $ } = tl;
  const NAME = 2.85;
  const END = NAME + 2.1;

  tw(".hero-term", 0.1, 0.5, { opacity: [0, 1], y: [16, 0] }, E.outCubic);
  tw(".term-cmd", 0.4, 0.9, { chars: [0, 1] }, E.linear);
  tw(".term-row", 1.4, 0.4, { opacity: [0, 1], x: [-14, 0] }, E.outCubic, 0.11);
  tw(".hero-term", 2.5, 0.5, { opacity: 0, y: -40, blur: [0, 8] }, E.inCubic);

  tw(".hero-name .ln > span", NAME, 1.1, { yp: [115, 0] }, E.outExpo, 0.11);
  tw(".hero-rule", NAME + 0.4, 1.1, { sx: [0, 1] }, E.outExpo);
  tw(
    [$(".hero-role")!, $(".hero-sub")!, $(".hero-btns")!, $("#scroll-indicator")!],
    NAME + 0.55,
    0.8,
    { opacity: [0, 1], y: [20, 0] },
    E.outCubic,
    0.09,
  );
  tw(".hero-img-wrap", NAME + 0.1, 1.2, { opacity: [0, 1], scale: [0.9, 1] }, E.outExpo);
  tw(".hero-ring circle", NAME + 0.35, 1.6, { draw: [0, 1] }, E.inOutCubic);
  tl.finalize();

  // Al terminar se quitan los estilos en línea: el estado final es el CSS normal del hero.
  const finish = () => {
    tl.reset();
    hero.classList.remove("is-intro");
  };

  if (prefersReducedMotion()) {
    hero.classList.add("is-ready");
  } else {
    hero.classList.add("is-intro");
    tl.seek(0);
    hero.classList.add("is-ready");

    let start = performance.now();
    const loop = (now: number) => {
      const t = (now - start) / 1000;
      if (t >= END) return finish();
      tl.seek(t);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);

    // Si la persona ya quiere avanzar, se salta la espera del terminal.
    const skip = () => {
      const t = (performance.now() - start) / 1000;
      if (t < NAME - 0.35) start = performance.now() - (NAME - 0.35) * 1000;
    };
    for (const type of ["wheel", "touchstart", "keydown", "pointerdown"]) {
      addEventListener(type, skip, { once: true, passive: true });
    }
  }
}
