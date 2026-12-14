/* =========================================================
   MARTELARIA · ESCOLA DE MARCENARIA · interações e animações
   ========================================================= */

const CONFIG = {
  // Número do WhatsApp com DDI + DDD, só dígitos (ex.: "5515999999999").
  whatsapp: "551533423172",
  whatsappMsg: "Olá! Vim pelo site da Martelaria · Escola de Marcenaria e quero saber mais sobre os cursos.",
};

// Os 3 sites do grupo. Domínios provisórios: troque aqui quando estiverem registrados.
// Abrindo os arquivos direto do computador (file://), os links usam as pastas locais.
const SITES = {
  principal: { url: "https://martelaria.com.br", local: "../martelaria/index.html" },
  escola:    { url: "https://escolademarcenaria.com.br", local: "../escola_martelinho/index.html" },
  design:    { url: "https://martelariadesign.com.br", local: "../martelaria-design/index.html" },
};

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const html = document.documentElement;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
// celular: versão própria (abas, carrosséis, sem efeitos de rolagem presa)
const isMobile = matchMedia("(max-width: 760px)").matches;
if (isMobile) html.classList.add("is-mobile");
const hasGsap = !!(window.gsap && window.ScrollTrigger);
if (reduced) html.classList.add("reduced");

const waLink = (msg) => `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(msg)}`;
$$(".js-whatsapp").forEach((a) => (a.href = waLink(CONFIG.whatsappMsg)));
$$("[data-wa]").forEach((a) => (a.href = waLink(a.dataset.wa)));

// links entre os sites do grupo
$$("[data-site]").forEach((a) => {
  const s = SITES[a.dataset.site];
  if (!s) return;
  a.href = (location.protocol === "file:" ? s.local : s.url) + (a.dataset.hash || "");
});

$("#year").textContent = new Date().getFullYear();
$("#tbDate").textContent = new Date().toLocaleDateString("pt-BR");

/* ---------- Sem GSAP: mostra tudo e sai ---------- */
if (!hasGsap) {
  $("#loader")?.remove();
  document.body.classList.remove("is-loading");
  html.classList.add("no-js");
}

/* ---------- Smooth scroll ---------- */
let lenis = null;
if (hasGsap && window.Lenis && !reduced && !isMobile) {
  lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1 });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}

function scrollToEl(target) {
  const el = typeof target === "string" ? $(target) : target;
  if (!el) return;
  if (lenis) lenis.scrollTo(el, { offset: -60, duration: 1.4 });
  else el.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
}

$$('a[href^="#"]').forEach((a) => {
  a.addEventListener("click", (e) => {
    const id = a.getAttribute("href");
    if (id.length < 2) return;
    const el = $(id);
    if (!el) return;
    e.preventDefault();
    closeMenu();
    scrollToEl(el);
  });
});

/* ---------- Menu mobile ---------- */
const burger = $("#burger");
function closeMenu() {
  document.body.classList.remove("menu-open");
  burger.setAttribute("aria-expanded", "false");
  lenis?.start();
}
burger.addEventListener("click", () => {
  const open = document.body.classList.toggle("menu-open");
  burger.setAttribute("aria-expanded", String(open));
  open ? lenis?.stop() : lenis?.start();
});

/* ---------- Header ---------- */
const header = $("#header");
const ecoH = $(".eco")?.offsetHeight || 0;
let lastY = 0;
function onScrollHeader() {
  const y = window.scrollY;
  // o header desce junto com a barra do grupo até ela sair da tela
  header.style.top = Math.max(0, ecoH - y) + "px";
  header.classList.toggle("is-scrolled", y > 30);
  header.classList.toggle("is-hidden", y > 400 && y > lastY && !document.body.classList.contains("menu-open"));
  lastY = y;
}
addEventListener("scroll", onScrollHeader, { passive: true });
onScrollHeader();

// item ativo do menu
const navLinks = $$(".nav a");
const io = new IntersectionObserver((entries) => {
  entries.forEach((en) => {
    if (!en.isIntersecting) return;
    navLinks.forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === `#${en.target.id}`));
  });
}, { rootMargin: "-45% 0px -50% 0px" });
["metodo", "cursos", "profissionais", "teste", "mural", "duvidas"].forEach((id) => $("#" + id) && io.observe($("#" + id)));

/* ---------- Dock mobile ---------- */
const dock = $("#dock");
const dockIO = new IntersectionObserver((entries) => {
  entries.forEach((en) => dock.dataset[en.target.dataset.dock] = en.isIntersecting ? "1" : "");
  dock.classList.toggle("is-on", !dock.dataset.hero && !dock.dataset.form);
});
$("#inicio").dataset.dock = "hero";
$("#inscricao").dataset.dock = "form";
dockIO.observe($("#inicio"));
dockIO.observe($("#inscricao"));

/* ---------- Botões: preenchimento a partir do cursor ---------- */
$$("[data-fill]").forEach((b) => {
  const set = (e) => {
    const r = b.getBoundingClientRect();
    b.style.setProperty("--mx", `${e.clientX - r.left}px`);
    b.style.setProperty("--my", `${e.clientY - r.top}px`);
  };
  b.addEventListener("pointerenter", set);
  b.addEventListener("pointerleave", set);
});

/* =========================================================
   HERO: papel quadriculado que você rabisca com o lápis
   ========================================================= */
(function sketch() {
  const cv = $("#sketch");
  const hero = $("#inicio");
  if (!cv || reduced || isMobile) return;
  const ctx = cv.getContext("2d");
  let w, h, dpr;
  const pts = [];
  const mouse = { x: -999, y: -999, on: false };
  const LIFE = 1400;

  function size() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    w = hero.clientWidth; h = hero.clientHeight;
    cv.width = w * dpr; cv.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  size();
  addEventListener("resize", size);

  const add = (x, y) => {
    const r = hero.getBoundingClientRect();
    mouse.x = x - r.left; mouse.y = y - r.top; mouse.on = true;
    pts.push({ x: mouse.x, y: mouse.y, t: performance.now() });
  };
  hero.addEventListener("pointermove", (e) => add(e.clientX, e.clientY));
  hero.addEventListener("pointerleave", () => (mouse.on = false));

  let visible = true;
  new IntersectionObserver(([en]) => (visible = en.isIntersecting)).observe(hero);

  function frame(now) {
    requestAnimationFrame(frame);
    if (!visible) return;
    ctx.clearRect(0, 0, w, h);
    while (pts.length && now - pts[0].t > LIFE) pts.shift();

    // traço de lápis de carpinteiro
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      const life = 1 - (now - b.t) / LIFE;
      ctx.strokeStyle = `rgba(255,74,28,${life * 0.85})`;
      ctx.lineWidth = 1 + life * 2.2;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }

    // guias de CAD seguindo o cursor
    if (mouse.on && finePointer) {
      ctx.save();
      ctx.strokeStyle = "rgba(30,68,216,.35)";
      ctx.setLineDash([4, 6]); ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, mouse.y); ctx.lineTo(w, mouse.y);
      ctx.moveTo(mouse.x, 0); ctx.lineTo(mouse.x, h);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "rgba(16,22,43,.75)";
      ctx.font = "500 11px 'IBM Plex Mono', monospace";
      ctx.fillText(`x ${Math.round(mouse.x)} · y ${Math.round(mouse.y)} mm`, mouse.x + 12, mouse.y - 10);
      ctx.restore();
    }
  }
  requestAnimationFrame(frame);
})();

/* ---------- Título com fonte variável que reage ao cursor ---------- */
const chars = [];
$$("#heroTitle .vf").forEach((word) => {
  const txt = word.textContent;
  word.textContent = "";
  [...txt].forEach((c) => {
    const s = document.createElement("span");
    s.className = "ch"; s.textContent = c;
    word.appendChild(s);
    chars.push({ el: s, wd: 92, wg: 800 });
  });
});

if (finePointer && !reduced) {
  let mx = -9999, my = -9999;
  $("#inicio").addEventListener("pointermove", (e) => { mx = e.clientX; my = e.clientY; });
  $("#inicio").addEventListener("pointerleave", () => { mx = my = -9999; });
  (function loop() {
    requestAnimationFrame(loop);
    for (const c of chars) {
      const r = c.el.getBoundingClientRect();
      const d = Math.hypot(r.left + r.width / 2 - mx, r.top + r.height / 2 - my);
      const k = Math.max(0, 1 - d / 260);
      const twd = 92 + k * 33;   // largo perto do cursor
      const twg = 800 - k * 480; // fino perto do cursor
      c.wd += (twd - c.wd) * 0.14;
      c.wg += (twg - c.wg) * 0.14;
      c.el.style.fontVariationSettings = `"wdth" ${c.wd.toFixed(1)}, "wght" ${c.wg.toFixed(0)}`;
    }
  })();
}

/* ---------- Lápis: prepara traços SVG ---------- */
function prepStroke(path) {
  const len = path.getTotalLength();
  path.style.strokeDasharray = len;
  path.style.strokeDashoffset = len;
  return len;
}

/* =========================================================
   GSAP
   ========================================================= */
if (hasGsap) {
  gsap.registerPlugin(ScrollTrigger);

  /* ----- Loader ----- */
  const loaderTl = gsap.timeline();
  const counter = { v: 0 };
  loaderTl.to(counter, {
    v: 100, duration: reduced ? 0.1 : isMobile ? 0.8 : 1.5, ease: "power2.inOut",
    onUpdate: () => {
      $("#loaderCount").textContent = Math.round(counter.v);
      $("#loaderFill").style.width = counter.v + "%";
    },
  })
  .to("#loader", { clipPath: "inset(0 0 100% 0)", duration: reduced ? 0.1 : 0.9, ease: "power4.inOut" }, "+=.15")
  .add(() => { $("#loader").remove(); document.body.classList.remove("is-loading"); ScrollTrigger.refresh(); })
  .add(heroIntro(), "-=.5");
  gsap.set("#loader", { clipPath: "inset(0 0 0% 0)" });

  function heroIntro() {
    const tl = gsap.timeline();
    const circle = $(".pencil--circle path");
    prepStroke(circle);
    tl.from(".hero__title .ch, .hero__title .circled em", {
      yPercent: 110, opacity: 0, rotate: 8, duration: 1, ease: "expo.out", stagger: 0.022,
    })
      .to(".hero .reveal", { opacity: 1, y: 0, duration: 0.9, ease: "power3.out", stagger: 0.08 }, "-=.7")
      .from(".snap--a", { y: 120, rotate: 18, opacity: 0, duration: 1.2, ease: "expo.out" }, "-=1")
      .from(".snap--b", { y: 160, rotate: -24, opacity: 0, duration: 1.2, ease: "expo.out" }, "-=1")
      .from(".tape", { scaleX: 0, duration: 0.5, stagger: 0.1, ease: "back.out(3)" }, "-=.6")
      .to(circle, { strokeDashoffset: 0, duration: 1.1, ease: "power2.inOut" }, "-=.6")
      .from(".hero__note", { opacity: 0, x: -20, duration: 0.6 }, "-=.3")
      .from(".hero__tag", { opacity: 0, scale: 0.6, duration: 0.6, ease: "back.out(2)" }, "-=.4")
      .from(".titleblock > div", { opacity: 0, y: 10, stagger: 0.07, duration: 0.5 }, "-=.6");
    return tl;
  }

  /* ----- Parallax das fotos do hero ----- */
  if (finePointer && !reduced) {
    const snaps = $$(".snap").map((el) => ({
      el, d: +el.dataset.depth,
      x: gsap.quickTo(el, "x", { duration: 0.8, ease: "power3" }),
      y: gsap.quickTo(el, "y", { duration: 0.8, ease: "power3" }),
    }));
    $("#inicio").addEventListener("pointermove", (e) => {
      const nx = e.clientX / innerWidth - 0.5, ny = e.clientY / innerHeight - 0.5;
      snaps.forEach((s) => { s.x(nx * s.d); s.y(ny * s.d); });
    });
  }
  if (!isMobile) gsap.to(".hero__visual", {
    yPercent: -12, ease: "none",
    scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true },
  });

  /* ----- Fita métrica: loop infinito acelerado pela rolagem ----- */
  const track = $("#ticker");
  track.innerHTML += track.innerHTML;
  const tick = gsap.to(track, { xPercent: -50, duration: 28, ease: "none", repeat: -1 });
  ScrollTrigger.create({
    onUpdate: (self) => {
      const boost = Math.min(6, 1 + Math.abs(self.getVelocity()) / 400);
      gsap.to(tick, {
        timeScale: boost, duration: 0.2, overwrite: true,
        onComplete: () => gsap.to(tick, { timeScale: 1, duration: 1.2 }),
      });
    },
  });

  /* ----- Títulos: palavras sobem ----- */
  $$(".split").forEach((t) => {
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(" ")); return; }
            const w = document.createElement("span"); w.className = "w";
            const i = document.createElement("span"); i.textContent = part;
            w.appendChild(i); frag.appendChild(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && !n.classList.contains("w")) walk(n);
      });
    };
    walk(t);
    gsap.from($$(".w > span", t), {
      yPercent: 105, duration: 1, ease: "expo.out", stagger: 0.045,
      scrollTrigger: { trigger: t, start: "top 85%", onEnter: () => t.classList.add("is-in") },
    });
  });
  $$(".mark").forEach((m) => {
    if (m.closest(".split")) return;
    ScrollTrigger.create({ trigger: m, start: "top 85%", onEnter: () => m.classList.add("is-in") });
  });

  /* ----- Revelação genérica ----- */
  $$(".lead, .kicker, .counters > div, .acc details, #form > *, .faq__side .btn, .enroll__card, .q__opts button")
    .filter((el) => !el.closest(".hero"))
    .forEach((el) => {
      gsap.from(el, {
        y: 30, opacity: 0, duration: 0.9, ease: "power3.out",
        scrollTrigger: { trigger: el, start: "top 90%" },
      });
    });

  /* ----- Cards empilhados: os de baixo afundam ----- */
  const cards = $$("#stack .card");
  if (!isMobile) cards.forEach((card, i) => {
    if (i === cards.length - 1) return;
    gsap.fromTo(card, { scale: 1, filter: "brightness(1)" }, {
      scale: 0.9 + i * 0.015, filter: "brightness(.92)", ease: "none",
      scrollTrigger: { trigger: cards[i + 1], start: "top bottom", end: "top 30%", scrub: true },
    });
  });
  cards.forEach((card) => {
    // só opacidade e posição: a foto usa rotate próprio no CSS
    gsap.from(card.querySelector(".card__pic"), {
      y: 30, opacity: 0, duration: 0.9, ease: "power3.out",
      scrollTrigger: { trigger: card, start: "top 80%" },
    });
  });

  /* ----- Blueprint: banquinho em vista explodida ----- */
  const svgO = { transformOrigin: "50% 50%" };
  const steps = $$("#bpSteps li");
  let curStep = -1;
  const setStep = (i) => {
    if (i === curStep) return;
    curStep = i;
    steps.forEach((s, k) => s.classList.toggle("is-active", k === i));
    $("#bpNum").textContent = String(i + 1).padStart(2, "0");
  };
  setStep(0);

  const dimPaths = $$(".dim path");
  dimPaths.forEach(prepStroke);
  const axis = $$(".bp-axis line");
  axis.forEach((l) => { const len = l.getTotalLength(); l.style.strokeDasharray = `${len}`; l.style.strokeDashoffset = len; });

  if (reduced || isMobile) {
    steps.forEach((s) => s.classList.add("is-active"));
    gsap.set([...dimPaths, ...axis], { strokeDashoffset: 0 });
    gsap.set(".stamp", { opacity: 1 });
  } else {
    gsap.set("#pcSeat", { y: -150, ...svgO });
    gsap.set("#pcApron", { y: -78 });
    gsap.set("#pcLegL", { x: -110, rotate: -12, ...svgO });
    gsap.set("#pcLegR", { x: 110, rotate: 12, ...svgO });
    gsap.set("#pcRail", { y: 120 });
    gsap.set("#pcDowels rect", { y: -40, opacity: 0 });
    gsap.set("#pcDowels rect:nth-child(odd)", { x: -110 });
    gsap.set("#pcDowels rect:nth-child(even)", { x: 110 });
    gsap.set(".dim text", { opacity: 0 });
    gsap.set(".stamp", { scale: 2.4, opacity: 0, rotate: -30, transformOrigin: "50% 50%" });

    const bp = gsap.timeline({
      defaults: { ease: "power2.inOut" },
      scrollTrigger: {
        trigger: "#metodo", start: "top top", end: "+=240%", scrub: 0.8, pin: true,
        onUpdate: (self) => {
          setStep(Math.min(4, Math.floor(self.progress * 5)));
          $("#bpBar").style.transform = `scaleX(${self.progress})`;
        },
      },
    });
    // 1 · projetar
    bp.to(axis, { strokeDashoffset: 0, duration: 1 })
      .from(".stool .pc:not(.pc--dowel)", { opacity: 0, scale: 0.85, stagger: 0.12, duration: 0.8, ...svgO }, 0)
    // 2 · medir & cortar
      .to("#pcLegL", { rotate: 0, duration: 1 }, 1)
      .to("#pcLegR", { rotate: 0, duration: 1 }, 1)
      .to("#pcSeat", { y: -120, duration: 1 }, 1)
    // 3 · furar & encaixar
      .to("#pcDowels rect", { y: 0, opacity: 1, stagger: 0.1, duration: 0.8, ease: "back.out(2)" }, 2)
    // 4 · montar
      .to("#pcLegL, #pcLegR, #pcDowels rect", { x: 0, duration: 1 }, 3)
      .to("#pcRail", { y: 0, duration: 1 }, 3)
      .to("#pcApron", { y: 0, duration: 1 }, 3.2)
      .to("#pcSeat", { y: 0, duration: 1 }, 3.4)
    // 5 · acabar
      .to(".pc__lbl", { opacity: 0, duration: 0.4 }, 4.2)
      .to(dimPaths, { strokeDashoffset: 0, duration: 0.6, stagger: 0.05 }, 4.3)
      .to(".dim text", { opacity: 1, duration: 0.3 }, 4.6)
      .to(".stamp", { scale: 1, opacity: 1, rotate: -12, duration: 0.5, ease: "back.out(2)" }, 4.7)
      .to({}, { duration: 0.4 });

    // o banquinho acompanha a posição dos furos
    gsap.set("#pcDowels", { y: -110 });
    bp.to("#pcDowels", { y: 0, duration: 1 }, 3.4);
  }

  /* ----- Cursos: as fichas são colocadas na mesa, uma a uma ----- */
  if (!reduced) {
    const sheets = $$(".sheet");
    const tl = gsap.timeline({ scrollTrigger: { trigger: "#railTrack", start: "top 82%" } });
    tl.from(sheets, {
      y: 140, opacity: 0, rotate: (i) => [-5, 4, -3][i] || 0, transformOrigin: "50% 100%",
      stagger: 0.14, duration: 1.1, ease: "expo.out", clearProps: "transform",
    })
      .from(".sheet__top", { clipPath: "inset(0 100% 0 0)", stagger: 0.14, duration: 0.7, ease: "power2.out" }, 0.35)
      .from(".sheet__img img", { scale: 1.25, stagger: 0.14, duration: 1.4, ease: "power3.out", clearProps: "transform" }, 0.1)
      .from(".sheet--feat .badge--red", { scale: 0, rotate: -40, duration: 0.6, ease: "back.out(3)" }, 0.8);

    gsap.from(".pro", {
      y: 90, opacity: 0, rotate: (i) => [3, -2, 2][i] || 0, transformOrigin: "50% 100%",
      stagger: 0.12, duration: 1, ease: "expo.out", clearProps: "transform",
      scrollTrigger: { trigger: ".pros__grid", start: "top 82%" },
    });
    gsap.from(".pro__ico", {
      rotate: -90, scale: 0.4, opacity: 0, stagger: 0.12, duration: 0.9, ease: "back.out(2)",
      scrollTrigger: { trigger: ".pros__grid", start: "top 78%" },
    });

    gsap.from(".next", {
      y: 60, opacity: 0, duration: 1, ease: "expo.out",
      scrollTrigger: { trigger: ".next", start: "top 85%" },
    });
    if (!isMobile) gsap.from(".next__img img", {
      scale: 1.2, yPercent: -8, ease: "none",
      scrollTrigger: { trigger: ".next", start: "top bottom", end: "bottom top", scrub: true },
    });
  }
  // barra de progresso do carrossel (mobile / tablet)
  const rail = $("#rail");
  rail.addEventListener("scroll", () => {
    const p = rail.scrollLeft / Math.max(1, rail.scrollWidth - rail.clientWidth);
    $("#railBar").style.transform = `scaleX(${p})`;
  }, { passive: true });

  /* ----- Mural ----- */
  gsap.from(".pol", {
    y: -140, opacity: 0, rotate: () => gsap.utils.random(-30, 30), stagger: 0.08, duration: 1.1, ease: "bounce.out",
    scrollTrigger: { trigger: "#board", start: "top 75%" },
  });

  /* ----- Contadores ----- */
  $$(".count").forEach((el) => {
    const to = parseFloat(el.dataset.to), dec = +(el.dataset.dec || 0);
    const o = { v: 0 };
    gsap.to(o, {
      v: to, duration: 2, ease: "power3.out",
      onUpdate: () => (el.textContent = o.v.toFixed(dec).replace(".", ",")),
      scrollTrigger: { trigger: el, start: "top 90%" },
    });
  });

  /* ----- CTA final e rodapé ----- */
  if (!isMobile) gsap.to("#saw", { rotate: 360, ease: "none", scrollTrigger: { trigger: ".final", start: "top bottom", end: "bottom top", scrub: true } });
  gsap.from(".final__title > span", {
    yPercent: 100, opacity: 0, stagger: 0.12, duration: 1.1, ease: "expo.out",
    scrollTrigger: { trigger: ".final", start: "top 70%" },
  });
  const fw = { v: 0 };
  if (!isMobile) gsap.to(fw, {
    v: 100, ease: "none",
    onUpdate: () => $(".footer__word").style.setProperty("--fw", fw.v + "%"),
    scrollTrigger: { trigger: ".footer__word", start: "top bottom", end: "bottom bottom", scrub: true },
  });

  // gatilhos criados antes dos pins precisam medir depois deles
  ScrollTrigger.sort();
  addEventListener("load", () => ScrollTrigger.refresh());
}

/* ---------- Agenda das turmas: os dias de aula acendem em sequência ---------- */
(() => {
  const ag = $("#agenda");
  if (!ag) return;
  $$("#agenda .ag__row i").forEach((d, k) => d.style.setProperty("--d", k));
  if (reduced) { ag.classList.add("is-in"); return; }
  const io = new IntersectionObserver(([en]) => {
    if (en.isIntersecting) { ag.classList.add("is-in"); io.disconnect(); }
  }, { threshold: 0.5 });
  io.observe(ag);
})();

/* =========================================================
   TESTE: qual curso?
   ========================================================= */
(function quiz() {
  const box = $("#quiz");
  const qs = $$(".q", box);
  const dots = $$("#quizDots li");
  const ans = [];
  // os títulos batem com os valores do formulário de inscrição
  const COURSES = {
    basico: {
      title: "Curso Básico",
      text: "Você quer pôr a mão na madeira, e é exatamente isso que o básico faz: 18 horas de prática, materiais e apostila inclusos, até sair com o seu móvel pronto. Turma noturna todo mês ou intensivo de fim de semana.",
    },
    avancado: {
      title: "Curso Avançado",
      text: "Você já tem base, então é hora de subir de nível: técnicas mais refinadas e projetos mais complexos, na oficina, com quem faz isso todo dia.",
    },
    projeto: {
      title: "Curso de Projeto (SketchUp)",
      text: "Seu caminho começa no projeto: modelagem 3D, detalhamento e lista de corte. 100% online, em 12x de R$ 79,90 ou R$ 799 à vista.",
    },
    montador: {
      title: "Curso de Montador de Móveis",
      text: "Você quer fazer da montagem a sua profissão: leitura de projeto, ferragens, ajustes e acabamento final, com quem monta móvel todo dia.",
    },
  };

  function show(i) {
    qs.forEach((q, k) => q.classList.toggle("is-active", k === i));
    dots.forEach((d, k) => d.classList.toggle("is-on", k <= Math.min(i, 2)));
    if (hasGsap && !reduced) {
      gsap.fromTo(qs[i].children, { y: 30, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.06, duration: 0.6, ease: "power3.out" });
    }
  }

  function result() {
    const [goal, level, place] = ans;
    let key = goal.v;
    if (key === "montador") key = "montador";
    else if (place.v === "online") key = "projeto";
    else if (key === "avancado" && level.v === "zero") key = "basico";
    else if (key === "basico" && level.v === "pro") key = "avancado";
    else if (place.v === "presencial" && key === "projeto") key = level.v === "zero" ? "basico" : "avancado";
    const c = COURSES[key];
    $("#resTitle").textContent = c.title;
    $("#resText").textContent = c.text;
    $("#resWhats").href = waLink(
      `Olá! Fiz o teste no site da Martelaria · Escola de Marcenaria e o curso indicado foi "${c.title}". ` +
      `Minha experiência: ${level.label}. Quero saber das próximas turmas!`
    );
    // já deixa a carteirinha preenchida com o curso indicado
    const radio = $(`#fCurso input[value="${c.title}"]`);
    if (radio) { radio.checked = true; radio.dispatchEvent(new Event("change", { bubbles: true })); }
    show(3);
    if (hasGsap && !reduced) gsap.from(".result__stamp", { scale: 3, opacity: 0, rotate: -60, duration: 0.7, ease: "back.out(2)", delay: 0.2 });
  }

  qs.slice(0, 3).forEach((q, i) => {
    $$("button", q).forEach((b) => {
      b.addEventListener("click", () => {
        $$("button", q).forEach((x) => x.classList.remove("is-picked"));
        b.classList.add("is-picked");
        ans[i] = { v: b.dataset.v, label: b.dataset.level || b.textContent.trim() };
        setTimeout(() => (i < 2 ? show(i + 1) : result()), 320);
      });
    });
  });

  $("#quizRestart").addEventListener("click", () => {
    ans.length = 0;
    $$(".is-picked", box).forEach((b) => b.classList.remove("is-picked"));
    show(0);
  });
})();

/* =========================================================
   MURAL: fotos arrastáveis
   ========================================================= */
(function board() {
  const board = $("#board");
  if (!matchMedia("(min-width: 761px)").matches) return;
  let z = 10;
  $$(".pol", board).forEach((p) => {
    let sx, sy, ox, oy, dragging = false;
    p.addEventListener("pointerdown", (e) => {
      dragging = true;
      p.setPointerCapture(e.pointerId);
      p.classList.add("is-drag");
      p.style.zIndex = ++z;
      sx = e.clientX; sy = e.clientY;
      ox = p.offsetLeft; oy = p.offsetTop;
      p.style.transform = `rotate(0deg) scale(1.05)`;
    });
    p.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const maxX = board.clientWidth - p.offsetWidth, maxY = board.clientHeight - p.offsetHeight;
      p.style.left = Math.max(-40, Math.min(maxX + 40, ox + e.clientX - sx)) + "px";
      p.style.top = Math.max(-20, Math.min(maxY + 20, oy + e.clientY - sy)) + "px";
    });
    const end = () => {
      if (!dragging) return;
      dragging = false;
      p.classList.remove("is-drag");
      p.style.transform = `rotate(${(Math.random() * 14 - 7).toFixed(1)}deg)`;
    };
    p.addEventListener("pointerup", end);
    p.addEventListener("pointercancel", end);
  });
})();

/* =========================================================
   FAQ: abre e fecha com animação
   ========================================================= */
$$("#acc details").forEach((d) => {
  const body = $(".acc__body", d);
  $("summary", d).addEventListener("click", (e) => {
    if (!hasGsap || reduced) return;
    e.preventDefault();
    if (d.open) {
      gsap.to(body, { height: 0, duration: 0.45, ease: "power3.inOut", onComplete: () => { d.open = false; body.style.height = ""; ScrollTrigger.refresh(); } });
    } else {
      d.open = true;
      gsap.fromTo(body, { height: 0 }, { height: "auto", duration: 0.55, ease: "power3.out", onComplete: () => ScrollTrigger.refresh() });
    }
  });
});

/* =========================================================
   INSCRIÇÃO: carteirinha ao vivo + WhatsApp
   ========================================================= */
(function enroll() {
  const form = $("#form");
  const nome = $("#fNome");
  const card = $("#idcard");
  const num = String(Math.floor(1000 + Math.random() * 9000));
  $("#idNum").textContent = num;

  const pop = () => { card.classList.remove("is-pop"); void card.offsetWidth; card.classList.add("is-pop"); };
  // a escolha de turma só vale para os cursos presenciais
  const PRESENCIAL = ["Curso Básico", "Curso Avançado", "Ainda não sei"];
  const turmaField = $("#fTurma").closest(".field");
  const syncTurma = () => (turmaField.hidden = !PRESENCIAL.includes(form.querySelector('[name="curso"]:checked').value));
  form.addEventListener("change", (e) => { if (e.target.name === "curso") syncTurma(); });
  syncTurma();
  const initials = (n) => n.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join("") || "?";

  nome.addEventListener("input", () => {
    const v = nome.value.trim();
    $("#idNome").textContent = v || "Seu nome aqui";
    $("#idInitials").textContent = initials(v);
    nome.classList.remove("is-err");
    $("#formErr").textContent = "";
  });
  form.addEventListener("change", (e) => {
    if (e.target.name === "curso") { $("#idCurso").textContent = e.target.value; pop(); }
    if (e.target.name === "nivel") { $("#idNivel").textContent = e.target.value; pop(); }
  });

  // botões dos cursos pré-selecionam o curso
  $$("[data-course]").forEach((b) => b.addEventListener("click", () => {
    const r = $(`#fCurso input[value="${b.dataset.course}"]`);
    if (r) { r.checked = true; r.dispatchEvent(new Event("change", { bubbles: true })); }
    setTimeout(() => nome.focus({ preventScroll: true }), 1200);
  }));

  // inclinação 3D da carteirinha
  if (finePointer && !reduced) {
    const wrap = $(".enroll__card");
    wrap.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      card.style.transform = `rotateY(${(px - 0.5) * 18}deg) rotateX(${(0.5 - py) * 14}deg)`;
      card.style.setProperty("--sx", `${px * 100}%`);
      card.style.setProperty("--sy", `${py * 100}%`);
    });
    wrap.addEventListener("pointerleave", () => (card.style.transform = ""));
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const n = (fd.get("nome") || "").trim();
    if (n.length < 2) {
      nome.classList.add("is-err");
      $("#formErr").textContent = "Coloca seu nome pra gente saber com quem está falando 🙂";
      nome.focus();
      return;
    }
    const msg = [
      `Olá! Sou ${n} e vim pelo site da Martelaria · Escola de Marcenaria.`,
      `Interesse: ${fd.get("curso")}`,
      `Experiência: ${fd.get("nivel")}`,
      PRESENCIAL.includes(fd.get("curso")) ? `Turma preferida: ${fd.get("turma")}` : "",
      fd.get("msg")?.trim() ? `Obs.: ${fd.get("msg").trim()}` : "",
      `(Carteirinha nº ${num})`,
    ].filter(Boolean).join("\n");
    window.open(waLink(msg), "_blank", "noopener");
  });
})();

/* =========================================================
   CELULAR: abas, gaveta do grupo e carrosséis
   ========================================================= */
(function mobileApp() {
  if (!isMobile) return;

  /* ----- Abas: marca a seção em que a pessoa está ----- */
  const tabs = $$("#tabbar a");
  const TAB_OF = { cursos: "cursos", profissionais: "cursos", teste: "teste", mural: "mural", duvidas: "duvidas", inscricao: "inscricao" };
  const setTab = (id) => tabs.forEach((t) => t.classList.toggle("is-active", t.dataset.tab === id));
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) setTab(TAB_OF[en.target.id] || ""); });
  }, { rootMargin: "-40% 0px -55% 0px" });
  // seções sem aba (capa, método, CTA final, rodapé) apagam a marcação
  $$("main > section, .footer").forEach((s) => spy.observe(s));

  /* ----- Gaveta: Grupo Martelaria + contato ----- */
  const sheet = $("#gsheet"), grpBtn = $("#grpBtn");
  const openSheet = (open) => {
    document.body.classList.toggle("sheet-open", open);
    sheet.setAttribute("aria-hidden", String(!open));
    grpBtn.setAttribute("aria-expanded", String(open));
    if (open) panel.focus({ preventScroll: true });
  };
  grpBtn.addEventListener("click", () => openSheet(!document.body.classList.contains("sheet-open")));
  $$("[data-close]", sheet).forEach((el) => el.addEventListener("click", () => openSheet(false)));
  addEventListener("keydown", (e) => { if (e.key === "Escape") openSheet(false); });
  // arrastar a gaveta pra baixo fecha
  const panel = $(".gsheet__panel", sheet);
  let y0 = null;
  panel.addEventListener("touchstart", (e) => (y0 = e.touches[0].clientY), { passive: true });
  panel.addEventListener("touchmove", (e) => {
    if (y0 === null) return;
    const dy = Math.max(0, e.touches[0].clientY - y0);
    panel.style.transform = `translateY(${dy}px)`;
  }, { passive: true });
  panel.addEventListener("touchend", (e) => {
    const dy = e.changedTouches[0].clientY - (y0 ?? 0);
    panel.style.transform = "";
    y0 = null;
    if (dy > 70) openSheet(false);
  });

  /* ----- Carrosséis: contador + pontos sincronizados com o deslize ----- */
  function carousel(scroller, items, label) {
    if (!scroller || items.length < 2) return;
    const bar = document.createElement("div");
    bar.className = "m-dots";
    bar.setAttribute("aria-hidden", "true");
    bar.innerHTML = `<span class="m-dots__n mono"><b>01</b> / ${String(items.length).padStart(2, "0")}</span>` +
      `<span class="m-dots__d">${items.map(() => "<i></i>").join("")}</span>` +
      (label ? `<span class="m-dots__l mono">${label}</span>` : "");
    scroller.after(bar);
    const n = $("b", bar), dots = $$("i", bar);
    let cur = -1;
    const update = () => {
      const left = scroller.getBoundingClientRect().left;
      let best = 0, bestD = Infinity;
      items.forEach((it, k) => {
        const d = Math.abs(it.getBoundingClientRect().left - left - 16);
        if (d < bestD) { bestD = d; best = k; }
      });
      // chegou no fim do trilho: último item
      if (scroller.scrollLeft + scroller.clientWidth >= scroller.scrollWidth - 4) best = items.length - 1;
      if (best === cur) return;
      cur = best;
      n.textContent = String(best + 1).padStart(2, "0");
      dots.forEach((d, k) => d.classList.toggle("is-on", k === best));
    };
    scroller.addEventListener("scroll", () => requestAnimationFrame(update), { passive: true });
    update();
  }
  carousel($("#stack"), $$("#stack .card"), "deslize");
  carousel($("#rail"), $$("#railTrack .sheet"), "deslize");
  carousel($(".pros__grid"), $$(".pros__grid .pro"), "deslize");
  carousel($("#board"), $$("#board .pol"), "deslize");
})();
