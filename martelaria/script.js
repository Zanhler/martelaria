/* =========================================================
   MARTELARIA — interações e animações
   ========================================================= */

/* ---------- CONFIGURAÇÃO DO CLIENTE ---------- */
const CONFIG = {
  // Número do WhatsApp com DDI + DDD, só dígitos (ex.: "5515999999999").
  // Enquanto vazio, os botões levam para o Instagram.
  whatsapp: "551533423172",
  whatsappMsg: "Olá! Vim pelo site da Martelaria e gostaria de mais informações.",
  instagram: "https://www.instagram.com/martelaria/",
  // Horário de funcionamento — [abre, fecha] em horas; null = fechado.
  // Índice 0 = domingo. Confirmar com o cliente (Google informa fechamento às 20h).
  hours: [null, [8, 20], [8, 20], [8, 20], [8, 20], [8, 20], [8, 14]],
};

// Os 3 sites do grupo. Domínios PROVISÓRIOS: confirmar com a cliente antes de publicar.
// Abrindo os arquivos direto do computador (file://), os links usam as pastas locais.
const SITES = {
  principal: { url: "https://martelaria.com.br", local: "../martelaria/index.html" },
  escola:    { url: "https://escolademarcenaria.com.br", local: "../escola_martelinho/index.html" },
  design:    { url: "https://martelariadesign.com.br", local: "../martelaria-design/index.html" },
};

document.documentElement.classList.add("js");
const hasGSAP = typeof window.gsap !== "undefined";
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const isTouch = window.matchMedia("(hover: none), (pointer: coarse)").matches;
// versão de celular: layout, barra de abas e carrosséis valem até 760px
const mobileMQ = window.matchMedia("(max-width: 760px)");
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];

/* ---------- LINKS DE CONTATO ---------- */
const waHref = (msg) => CONFIG.whatsapp
  ? `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(msg)}`
  : CONFIG.instagram;
$$(".js-whatsapp").forEach((a) => (a.href = waHref(CONFIG.whatsappMsg)));
$$(".js-whatsapp-prod").forEach((a) => (a.href = waHref("Olá! Vim pelo site da Martelaria e quero orçar um projeto + produção, pronto para montar.")));
$("#year").textContent = new Date().getFullYear();

/* ---------- LINKS ENTRE OS SITES DO GRUPO ---------- */
$$("[data-site]").forEach((a) => {
  const site = SITES[a.dataset.site];
  if (!site) return;
  a.href = (location.protocol === "file:" ? site.local : site.url) + (a.dataset.hash || "");
});

/* ---------- ABERTO / FECHADO ---------- */
(function openStatus() {
  const now = new Date();
  const day = now.getDay();
  const h = now.getHours() + now.getMinutes() / 60;
  const today = CONFIG.hours[day];
  const fmt = (n) => `${String(Math.floor(n)).padStart(2, "0")}:${n % 1 ? "30" : "00"}`;
  let open = false, text;
  if (today && h >= today[0] && h < today[1]) {
    open = true;
    text = `Aberto · Fecha ${fmt(today[1])}`;
  } else {
    let i = 0, next;
    if (today && h < today[0]) next = { d: 0, o: today[0] };
    while (!next && i < 7) {
      i++;
      const t = CONFIG.hours[(day + i) % 7];
      if (t) next = { d: i, o: t[0] };
    }
    const names = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
    const when = next.d === 0 ? "hoje" : next.d === 1 ? "amanhã" : names[(day + next.d) % 7];
    text = `Fechado · Abre ${when} ${fmt(next.o)}`;
  }
  [["#statusPill", "#statusText"], ["#statusPill2", "#statusText2"]].forEach(([p, t]) => {
    $(p).classList.add(open ? "is-open" : "is-closed");
    $(t).textContent = text;
  });
})();

/* ---------- MENU MOBILE ---------- */
const burger = $("#burger");
const mmenu = $("#mmenu");
function toggleMenu(force) {
  const open = force ?? !mmenu.classList.contains("is-open");
  mmenu.classList.toggle("is-open", open);
  burger.classList.toggle("is-open", open);
  burger.setAttribute("aria-expanded", open);
  document.body.style.overflow = open ? "hidden" : "";
}
burger.addEventListener("click", () => toggleMenu());
$$("#mmenu a").forEach((a) => a.addEventListener("click", () => toggleMenu(false)));

/* ---------- HEADER + RÉGUA DE PROGRESSO ---------- */
const header = $("#header");
const tape = $(".tape");
const fab = $(".fab");
let lastY = 0;
// parallax do hero calculado direto da rolagem: no topo o conteúdo volta sempre a 100%
const hero = $(".hero");
const heroImg = $(".hero__img");
const heroContent = $(".hero__content");
function heroParallax(y) {
  if (reduceMotion) return;
  if (mobileMQ.matches) { heroImg.style.translate = heroContent.style.translate = heroContent.style.opacity = ""; return; }
  const p = Math.min(Math.max(y / hero.offsetHeight, 0), 1);
  heroImg.style.translate = `0 ${p * 12}%`;
  heroContent.style.translate = `0 ${p * -18}%`;
  heroContent.style.opacity = 1 - p * 0.8;
}
// o header começa abaixo da barra do grupo e gruda no topo quando ela sai da tela
const eco = $("#eco");
function onScroll() {
  const y = window.scrollY;
  header.style.top = `${Math.max(0, eco.offsetHeight - y)}px`;
  heroParallax(y);
  const max = document.documentElement.scrollHeight - innerHeight;
  tape.style.setProperty("--p", `${(y / max) * 100}%`);
  header.classList.toggle("is-scrolled", y > 40);
  header.classList.toggle("is-hidden", y > lastY && y > 500 && !mmenu.classList.contains("is-open"));
  fab.classList.toggle("is-visible", y > innerHeight * 0.6);
  lastY = y;
}
addEventListener("scroll", onScroll, { passive: true });
onScroll();

// link ativo na navegação
const navLinks = $$(".nav a");
const io = new IntersectionObserver(
  (entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    navLinks.forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === `#${e.target.id}`));
  }),
  { rootMargin: "-45% 0px -50% 0px" }
);
$$("section[id]").forEach((s) => io.observe(s));

/* ---------- CURSOR ---------- */
if (!isTouch) {
  const cursor = $("#cursor");
  const label = $("#cursorLabel");
  let mx = innerWidth / 2, my = innerHeight / 2, cx = mx, cy = my;
  addEventListener("mousemove", (e) => { mx = e.clientX; my = e.clientY; cursor.classList.add("is-active"); });
  (function loop() {
    cx += (mx - cx) * 0.2;
    cy += (my - cy) * 0.2;
    cursor.style.transform = `translate(${cx}px, ${cy}px)`;
    requestAnimationFrame(loop);
  })();
  document.addEventListener("mouseleave", () => cursor.classList.remove("is-active"));
  document.addEventListener("mouseover", (e) => {
    const lbl = e.target.closest("[data-cursor]");
    const hov = e.target.closest("a, button, summary");
    cursor.classList.toggle("is-label", !!lbl);
    cursor.classList.toggle("is-hover", !lbl && !!hov);
    label.textContent = lbl ? lbl.dataset.cursor : "";
  });
}

/* ---------- BOTÕES MAGNÉTICOS ---------- */
if (!isTouch && !reduceMotion) {
  $$(".magnetic").forEach((el) => {
    el.addEventListener("mousemove", (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left - r.width / 2) * 0.3;
      const y = (e.clientY - r.top - r.height / 2) * 0.4;
      el.style.transform = `translate(${x}px, ${y}px)`;
    });
    el.addEventListener("mouseleave", () => (el.style.transform = ""));
  });
}

/* ---------- CARDS COM TILT ---------- */
if (!isTouch && !reduceMotion) {
  $$(".tilt").forEach((card) => {
    card.addEventListener("mousemove", (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = `perspective(900px) rotateY(${x * 8}deg) rotateX(${-y * 8}deg) translateZ(0)`;
    });
    card.addEventListener("mouseleave", () => {
      card.style.transition = "transform .6s cubic-bezier(.22,1,.36,1)";
      card.style.transform = "";
      setTimeout(() => (card.style.transition = ""), 600);
    });
  });
}

/* ---------- OFICINA: ETAPAS INTERATIVAS ---------- */
(function workshopSteps() {
  const ws = $("#ws");
  const steps = $$(".ws__step", ws);
  const imgs = $$(".ws__img", ws);
  const num = $("#wsNum");
  function go(i) {
    const cur = (i + steps.length) % steps.length;
    steps.forEach((s, k) => s.classList.toggle("is-active", k === cur));
    imgs.forEach((im, k) => im.classList.toggle("is-active", k === cur));
    num.textContent = String(cur + 1).padStart(2, "0");
  }
  steps.forEach((s, k) => {
    $("button", s).addEventListener("click", () => go(k));
    $(".ws__bar b", s).addEventListener("animationend", () => go(k + 1));
  });
  // avança sozinho só quando a seção está visível
  if (!reduceMotion) {
    new IntersectionObserver(([e]) => ws.classList.toggle("is-playing", e.isIntersecting), { threshold: 0.35 }).observe(ws);
  }
})();

/* ---------- QUAL É O SEU CASO? (seletor de perfil) ---------- */
(function profilePicker() {
  const tabs = $$(".pf__tab");
  const panels = $$(".pf__panel");
  const cta = $("#pfCta");
  const ctaLabel = $("#pfCtaLabel");
  function pick(i, focus) {
    const tab = tabs[i];
    tabs.forEach((t) => {
      const on = t === tab;
      t.classList.toggle("is-active", on);
      t.setAttribute("aria-selected", on);
      t.tabIndex = on ? 0 : -1;
    });
    panels.forEach((p) => {
      const on = p.id === tab.getAttribute("aria-controls");
      p.classList.toggle("is-active", on);
      p.hidden = !on;
      if (on && hasGSAP && !reduceMotion) {
        gsap.fromTo(p.children, { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, stagger: 0.06, ease: "power3.out" });
      }
    });
    const perfil = tab.dataset.perfil;
    ctaLabel.textContent = perfil;
    cta.href = waHref(`Olá! Vim pelo site da Martelaria. Sou ${perfil} e quero entender qual serviço é o ideal para mim.`);
    if (focus) tab.focus();
  }
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => pick(i));
    t.addEventListener("keydown", (e) => {
      const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!d) return;
      e.preventDefault();
      pick((i + d + tabs.length) % tabs.length, true);
    });
  });
  pick(0);
})();

/* ---------- ACORDEÃO ANIMADO ---------- */
$$(".acc").forEach((d) => {
  const summary = $("summary", d);
  const body = $(".acc__body", d);
  summary.addEventListener("click", (e) => {
    if (!hasGSAP || reduceMotion) return;
    e.preventDefault();
    if (d.open) {
      gsap.to(body, { height: 0, duration: 0.45, ease: "power3.inOut", onComplete: () => (d.open = false) });
    } else {
      d.open = true;
      gsap.fromTo(body, { height: 0 }, { height: "auto", duration: 0.55, ease: "power3.out" });
    }
  });
});

/* ---------- CELULAR: etapas da oficina como carrossel de fotos ---------- */
(function mobileWorkshop() {
  const ws = $("#ws");
  const imgs = $$(".ws__img", ws);
  const track = document.createElement("div");
  track.className = "m-ws";
  track.setAttribute("aria-label", "Como funciona a oficina, em 4 etapas");
  $$(".ws__step", ws).forEach((step, k) => {
    const card = document.createElement("article");
    card.className = "m-ws__card";
    const img = imgs[k];
    card.innerHTML =
      `<div class="m-ws__img"><img src="${img.getAttribute("src")}" alt="${img.alt}" loading="lazy" style="${img.getAttribute("style") || ""}" /><span class="mono">Etapa ${String(k + 1).padStart(2, "0")}</span></div>` +
      `<div class="m-ws__body"><strong>${$("strong", step).textContent}</strong><p>${$(".ws__desc > span", step).textContent}</p></div>`;
    track.appendChild(card);
  });
  ws.before(track);
})();

/* ---------- CELULAR: carrosséis com contador ---------- */
(function mobileCarousels() {
  const tracks = [".cutsheet", ".m-ws", ".rules__list", ".prod__line", ".install__opts", ".group__grid"];
  tracks.forEach((sel) => {
    const track = $(sel);
    if (!track) return;
    const items = [...track.children].filter((c) => !c.classList.contains("cutsheet__saw"));
    const total = String(items.length).padStart(2, "0");
    const pager = document.createElement("div");
    pager.className = "m-pager";
    pager.setAttribute("aria-hidden", "true");
    pager.innerHTML = `<span class="m-pager__n">01</span><i><b></b></i><span>${total}</span>`;
    track.after(pager);
    const n = $(".m-pager__n", pager);
    const bar = $("b", pager);
    const update = () => {
      const max = track.scrollWidth - track.clientWidth;
      const p = max > 0 ? track.scrollLeft / max : 0;
      const cur = Math.round(p * (items.length - 1));
      n.textContent = String(cur + 1).padStart(2, "0");
      bar.style.width = `${((cur + 1) / items.length) * 100}%`;
    };
    track.addEventListener("scroll", update, { passive: true });
    update();
  });
})();

/* ---------- CELULAR: barra de abas ---------- */
(function tabbar() {
  const tabs = $$("#tabbar [data-tab]");
  const order = tabs.map((t) => $(`#${t.dataset.tab}`));
  function spy() {
    if (!mobileMQ.matches) return;
    const mid = innerHeight * 0.4;
    let cur = -1;
    order.forEach((s, i) => { if (s.getBoundingClientRect().top <= mid) cur = i; });
    // depois de passar da última seção marcada, a aba "Visite" continua ativa
    tabs.forEach((t, i) => t.classList.toggle("is-active", i === cur));
  }
  addEventListener("scroll", spy, { passive: true });
  spy();
})();

/* ---------- CELULAR: folha com os sites do grupo ---------- */
(function groupSheet() {
  const sheet = $("#msheet");
  const btn = $("#mGroup");
  function toggle(open) {
    sheet.classList.toggle("is-open", open);
    sheet.setAttribute("aria-hidden", !open);
    btn.setAttribute("aria-expanded", open);
    document.body.style.overflow = open ? "hidden" : "";
    if (open) $(".msheet__x", sheet).focus({ preventScroll: true });
  }
  btn.addEventListener("click", () => toggle(true));
  $$("[data-close]", sheet).forEach((el) => el.addEventListener("click", () => toggle(false)));
  addEventListener("keydown", (e) => { if (e.key === "Escape" && sheet.classList.contains("is-open")) toggle(false); });
  // arrastar a folha para baixo fecha
  const panel = $(".msheet__panel", sheet);
  let y0 = null;
  panel.addEventListener("touchstart", (e) => (y0 = e.touches[0].clientY), { passive: true });
  panel.addEventListener("touchmove", (e) => {
    if (y0 === null) return;
    const dy = Math.max(0, e.touches[0].clientY - y0);
    panel.style.transform = `translateY(${dy}px)`;
  }, { passive: true });
  panel.addEventListener("touchend", (e) => {
    const dy = (e.changedTouches[0].clientY - (y0 ?? 0));
    panel.style.transform = "";
    y0 = null;
    if (dy > 90) toggle(false);
  });
})();

/* ---------- SERRAGEM NO HERO (canvas) ---------- */
(function sawdust() {
  const canvas = $("#sawdust");
  if (!canvas || reduceMotion || mobileMQ.matches) return; // no celular a serragem fica de fora (bateria e fluidez)
  const ctx = canvas.getContext("2d");
  let w, h, dpr, parts = [], mouse = { x: -999, y: -999 };
  const colors = ["#D9822B", "#F0A24A", "#B98A5A", "#F4EBDA"];
  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round((w * h) / 14000);
    parts = Array.from({ length: n }, () => spawn(true));
  }
  function spawn(anywhere) {
    return {
      x: Math.random() * w,
      y: anywhere ? Math.random() * h : -10,
      r: Math.random() * 2.2 + 0.4,
      vx: (Math.random() - 0.5) * 0.25,
      vy: Math.random() * 0.45 + 0.15,
      a: Math.random() * 0.6 + 0.2,
      c: colors[(Math.random() * colors.length) | 0],
      s: Math.random() * Math.PI * 2,
    };
  }
  canvas.parentElement.parentElement.addEventListener("mousemove", (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
  });
  let visible = true;
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(canvas);
  function tick() {
    requestAnimationFrame(tick);
    if (!visible) return;
    ctx.clearRect(0, 0, w, h);
    for (const p of parts) {
      p.s += 0.02;
      p.x += p.vx + Math.sin(p.s) * 0.2;
      p.y += p.vy;
      const dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
      if (d2 < 12000) { const f = (12000 - d2) / 12000; p.x += dx * 0.04 * f; p.y += dy * 0.04 * f; }
      if (p.y > h + 10 || p.x < -10 || p.x > w + 10) Object.assign(p, spawn(false));
      ctx.globalAlpha = p.a;
      ctx.fillStyle = p.c;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  resize();
  addEventListener("resize", resize);
  tick();
})();

/* ---------- UTILITÁRIOS DE TEXTO ---------- */
function splitWords(el) {
  const html = el.innerHTML.trim();
  const tmp = document.createElement("div");
  tmp.innerHTML = html;
  const out = [];
  tmp.childNodes.forEach((node) => {
    if (node.nodeType === 3) {
      node.textContent.split(/(\s+)/).forEach((t) => out.push(/^\s+$/.test(t) ? " " : t ? `<span class="w">${t}</span>` : ""));
    } else {
      node.textContent.split(/(\s+)/).forEach((t) => {
        if (/^\s+$/.test(t)) out.push(" ");
        else if (t) out.push(`<span class="w"><${node.tagName.toLowerCase()}>${t}</${node.tagName.toLowerCase()}></span>`);
      });
    }
  });
  el.innerHTML = out.join("");
  return $$(".w", el);
}
function splitLines(el) {
  const words = splitWords(el);
  const lines = [];
  let top = null;
  words.forEach((w) => {
    if (w.offsetTop !== top) { lines.push([]); top = w.offsetTop; }
    lines[lines.length - 1].push(w.outerHTML);
  });
  el.innerHTML = lines.map((l) => `<span class="sl"><span>${l.join(" ")}</span></span>`).join("");
  return $$(".sl > span", el);
}

/* ---------- ANIMAÇÕES (GSAP) ---------- */
const loader = $("#loader");
const counter = $("#loaderCount");

let loaded = false;
function finishLoading() {
  if (loaded) return;
  loaded = true;
  document.body.classList.remove("is-loading");
  if (!hasGSAP) {
    loader.remove();
    $$(".reveal-up").forEach((el) => (el.style.cssText = "opacity:1;transform:none"));
    return;
  }
  const tl = gsap.timeline();
  tl.to(loader, { yPercent: -100, duration: 1, ease: "expo.inOut", onComplete: () => loader.remove() })
    .from(".hero__img", { scale: 1.25, duration: 1.8, ease: "expo.out" }, "-=.6")
    .from(".hero__title .line > span", { yPercent: 110, duration: 1.1, stagger: 0.1, ease: "expo.out" }, "-=1.5")
    .to(".hero .reveal-up", { opacity: 1, y: 0, duration: 0.9, stagger: 0.1, ease: "power3.out" }, "-=.8")
    .from(".header", { opacity: 0, duration: 0.8, ease: "power2.out", clearProps: "all" }, "-=.9");
}

// contador do loader
(function runLoader() {
  if (reduceMotion) { counter.textContent = 100; return setTimeout(finishLoading, 200); }
  setTimeout(finishLoading, 4500); // garantia caso algum recurso demore
  let n = 0;
  const start = performance.now();
  const minTime = 1600;
  (function step(t) {
    const p = Math.min((t - start) / minTime, 1);
    n = Math.round(p * (document.readyState === "complete" ? 100 : 90));
    counter.textContent = n;
    if (loaded) return;
    if (p < 1 || document.readyState !== "complete") requestAnimationFrame(step);
    else { counter.textContent = 100; setTimeout(finishLoading, 200); }
  })(start);
})();

// no celular os cards ficam dentro de carrosséis: entram só com opacidade, sem deslocar (senão o carrossel corta)
const dy = (v) => (mobileMQ.matches ? 0 : v);

if (hasGSAP) {
  gsap.registerPlugin(ScrollTrigger);

  document.fonts.ready.then(() => {
    // títulos linha a linha
    $$(".split-lines").forEach((el) => {
      const lines = splitLines(el);
      gsap.from(lines, {
        yPercent: 110, duration: 1.1, stagger: 0.09, ease: "expo.out",
        scrollTrigger: { trigger: el, start: "top 85%" },
      });
    });

    // manifesto palavra a palavra
    const mWords = splitWords($(".split-words"));
    gsap.to(mWords, {
      opacity: 1, stagger: 0.05, ease: "none",
      scrollTrigger: { trigger: ".manifesto__text", start: "top 75%", end: "bottom 45%", scrub: true },
    });
    ScrollTrigger.refresh();
  });

  // reveal genérico fora do hero
  $$(".reveal-up").forEach((el) => {
    if (el.closest(".hero")) return;
    gsap.to(el, { opacity: 1, y: 0, duration: 0.9, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 88%" } });
  });

  // parallax do hero

  // oficina
  gsap.from(".ws__stage", { clipPath: "inset(0 0 100% 0 round 18px)", duration: 1.4, ease: "expo.inOut", scrollTrigger: { trigger: ".ws", start: "top 75%" } });
  gsap.from(".badge-spin", { scale: 0, rotate: -180, duration: 1.2, delay: 0.6, ease: "back.out(1.6)", scrollTrigger: { trigger: ".ws", start: "top 75%" } });
  gsap.from(".ws__step", { x: -30, opacity: 0, duration: 0.8, stagger: 0.1, ease: "power3.out", scrollTrigger: { trigger: ".ws", start: "top 75%" } });
  gsap.from(".ws__perks li", { y: 20, opacity: 0, duration: 0.6, stagger: 0.08, ease: "power3.out", scrollTrigger: { trigger: ".ws__perks", start: "top 92%" } });

  // números: cartões sobem e a contagem recomeça sempre que a seção volta a aparecer
  const statsTrigger = { trigger: ".stats", start: "top 85%", toggleActions: "restart none none reset" };
  gsap.from(".stat", { y: 50, opacity: 0, duration: 0.9, stagger: 0.12, ease: "power3.out", scrollTrigger: { ...statsTrigger } });
  ScrollTrigger.create({ trigger: ".stats", start: "top 85%", toggleClass: { targets: ".stats", className: "is-in" } });
  $$(".count").forEach((el, i) => {
    const to = parseFloat(el.dataset.to);
    const dec = parseInt(el.dataset.dec || 0, 10);
    const obj = { v: 0 };
    gsap.to(obj, {
      v: to, duration: 2.2, delay: i * 0.12, ease: "power2.out",
      scrollTrigger: { ...statsTrigger },
      onUpdate: () => (el.textContent = obj.v.toFixed(dec).replace(".", ",")),
    });
  });

  // etapas, serviços, cursos, galeria
  // chapa: as peças entram juntas, a serra passa e o corte (kerf) se abre
  const cut = gsap.timeline({ scrollTrigger: { trigger: "#cutsheet", start: "top 78%" } });
  cut.set(".cutsheet", { "--kerf": "0px" })
    .fromTo(".pc", { opacity: 0, y: dy(30) }, { opacity: 1, y: 0, duration: 0.7, stagger: 0.06, ease: "power3.out", clearProps: "transform" })
    .fromTo(".cutsheet__saw", { left: "0%", opacity: 1 }, { left: "100%", duration: 0.9, ease: "power2.inOut" }, "-=.2")
    .to(".cutsheet__saw", { opacity: 0, duration: 0.2 })
    .fromTo(".cutsheet", { "--kerf": "0px" }, { "--kerf": "7px", duration: 0.6, ease: "back.out(2)" }, "-=.35")
    .fromTo(".sheet-meta, .sheet-flow, .audience", { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.6, stagger: 0.1, clearProps: "transform" }, "-=.3");
  // perfil, regras da oficina, linha de produção e sites do grupo
  gsap.from(".pf__tab", { x: -30, opacity: 0, duration: 0.8, stagger: 0.08, ease: "power3.out", scrollTrigger: { trigger: ".pf", start: "top 80%" } });
  gsap.from(".pf__stage", { y: 40, opacity: 0, duration: 1, ease: "power3.out", scrollTrigger: { trigger: ".pf", start: "top 80%" } });
  gsap.from(".rule", { y: dy(40), opacity: 0, rotate: (i) => (mobileMQ.matches ? 0 : i % 2 ? 1.5 : -1.5), duration: 0.9, stagger: 0.1, ease: "power3.out", scrollTrigger: { trigger: ".rules", start: "top 82%" } });
  const prod = gsap.timeline({ scrollTrigger: { trigger: "#prodLine", start: "top 80%" } });
  prod.fromTo("#prodLine", { "--line": "0%" }, { "--line": "100%", duration: 1.4, ease: "power2.inOut" })
    .from(".prod__step", { y: dy(30), opacity: 0, duration: 0.7, stagger: 0.18, ease: "power3.out" }, 0.1);
  gsap.from(".opt", { y: dy(50), opacity: 0, duration: 0.9, stagger: 0.12, ease: "power3.out", scrollTrigger: { trigger: ".install", start: "top 82%" } });
  gsap.from(".gcard", { y: dy(70), opacity: 0, duration: 1, stagger: 0.14, ease: "power3.out", scrollTrigger: { trigger: ".group__grid", start: "top 82%" } });
  gsap.from(".acc", { y: 30, opacity: 0, duration: 0.7, stagger: 0.08, ease: "power3.out", scrollTrigger: { trigger: ".accordion", start: "top 82%" } });
  gsap.from(".info li", { y: 24, opacity: 0, duration: 0.7, stagger: 0.1, ease: "power3.out", scrollTrigger: { trigger: ".info", start: "top 85%" } });
  gsap.from(".visit__map", { clipPath: "inset(0 0 100% 0 round 18px)", duration: 1.4, ease: "expo.inOut", scrollTrigger: { trigger: ".visit__map", start: "top 80%" } });
  gsap.fromTo(".final__text > *", { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, stagger: 0.08, ease: "power3.out", clearProps: "transform", scrollTrigger: { trigger: ".final", start: "top 75%" } });
  gsap.fromTo(".final__photo img", { clipPath: "inset(100% 0 0 0 round 18px)" }, { clipPath: "inset(0% 0 0 0 round 18px)", duration: 1.3, ease: "expo.inOut", scrollTrigger: { trigger: ".final", start: "top 75%" } });
  gsap.fromTo(".brush", { scale: 0.6, rotate: -14, opacity: 0 }, { scale: 1, rotate: -4, opacity: 1, duration: 0.9, delay: 0.7, ease: "back.out(1.8)", scrollTrigger: { trigger: ".final", start: "top 75%" } });

}
