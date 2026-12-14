/* =========================================================
   MARTELARIA DESIGN · interações, animações e simulador
   ========================================================= */

const CONFIG = {
  // Número do WhatsApp com DDI + DDD, só dígitos.
  whatsapp: "551533423172",
  whatsappMsg: "Olá! Vim pelo site da Martelaria Design e quero conversar sobre um projeto.",
  // Preço por m² de fachada, por padrão, para mostrar uma faixa estimada no simulador.
  // Deixe null para NÃO mostrar valores (só a ficha técnica). Preencher com a cliente.
  // Ex.: { "Essencial": 1400, "Intermediário": 1900, "Alto padrão": 2600 }
  precoM2: null,
};

// Domínios provisórios do Grupo Martelaria: confirmar com a cliente antes de publicar.
const SITES = {
  principal: { url: "https://martelaria.com.br", local: "../martelaria/index.html" },
  escola:    { url: "https://escolademarcenaria.com.br", local: "../escola_martelinho/index.html" },
  design:    { url: "https://martelariadesign.com.br", local: "../martelaria-design/index.html" },
};

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
const hasGsap = !!(window.gsap && window.ScrollTrigger);
if (!hasGsap) document.documentElement.classList.add("no-gsap");

const waLink = (msg) => `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(msg)}`;
$$(".js-whatsapp").forEach((a) => (a.href = waLink(CONFIG.whatsappMsg)));

const isLocal = location.protocol === "file:";
$$("[data-site]").forEach((a) => {
  const s = SITES[a.dataset.site];
  if (!s) return;
  if (a.dataset.site === "design" && a.classList.contains("is-here")) { a.href = "#inicio"; return; }
  a.href = (isLocal ? s.local : s.url) + (a.dataset.hash || "");
});

$("#year").textContent = new Date().getFullYear();

/* ---------- Entrada: o painel se desenha e as portas se abrem ---------- */
const hasIntro = document.documentElement.classList.contains("has-intro");
// celular: experiência própria até 760px (barra de abas, carrosséis, entrada mais curta)
const isMobile = matchMedia("(max-width: 760px)").matches;
const INTRO_MS = isMobile ? 1500 : 2100;
if (hasIntro) {
  const intro = $("#intro");
  let done = false;
  const open = () => {
    if (done) return;
    done = true;
    intro.classList.add("is-open");
    document.documentElement.classList.remove("has-intro");
    setTimeout(() => intro.remove(), 1100);
  };
  setTimeout(open, INTRO_MS);
  intro.addEventListener("click", open);
}
const fmt = (n, d = 2) => n.toFixed(d).replace(".", ",");

/* ---------- Header e menu ---------- */
const header = $("#header");
addEventListener("scroll", () => header.classList.toggle("is-scrolled", scrollY > 12), { passive: true });

const burger = $("#burger");
const closeMenu = () => { document.body.classList.remove("menu-open"); burger.setAttribute("aria-expanded", "false"); };
burger.addEventListener("click", () => {
  const open = document.body.classList.toggle("menu-open");
  burger.setAttribute("aria-expanded", String(open));
});
$$(".mmenu a").forEach((a) => a.addEventListener("click", closeMenu));

const navLinks = $$(".nav a");
const io = new IntersectionObserver((es) => es.forEach((e) => {
  if (e.isIntersecting) navLinks.forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === `#${e.target.id}`));
}), { rootMargin: "-45% 0px -50% 0px" });
["detalhes", "projetos", "processo", "duvidas"].forEach((id) => io.observe($("#" + id)));

/* ---------- Etiquetas de ambiente: abrem o simulador com o ambiente escolhido ---------- */
$$(".ambs [data-amb]").forEach((t) => t.addEventListener("click", (e) => {
  e.preventDefault();
  sim.pick(t.dataset.amb);
  $("#simulador").scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
}));

/* ---------- Lightbox da galeria ---------- */
const lb = $("#lightbox");
$$("#gal .g").forEach((f) => f.addEventListener("click", () => {
  const img = f.querySelector("img");
  $("#lbImg").src = img.src; $("#lbImg").alt = img.alt;
  $("#lbCap").textContent = f.dataset.cap;
  lb.classList.add("is-open"); lb.setAttribute("aria-hidden", "false");
}));
const closeLb = () => { lb.classList.remove("is-open"); lb.setAttribute("aria-hidden", "true"); };
$("#lbClose").addEventListener("click", closeLb);
lb.addEventListener("click", (e) => { if (e.target === lb) closeLb(); });
addEventListener("keydown", (e) => { if (e.key === "Escape") { closeLb(); closeMenu(); } });

/* =========================================================
   SIMULADOR DE ORÇAMENTO PRÉVIO
   ========================================================= */
/* ---------- Desenho técnico da parede (simulador e mini-estúdio) ---------- */
const NS = "http://www.w3.org/2000/svg";
function renderElev(svg, c, animate) {
  const has = (it) => c.itens.includes(it);
  const W = c.sem ? 3 : c.W, H = c.sem ? 2.6 : c.H;
  const VW = 560, VH = 330, L = 34, R = 60, T = 40, B = 36;
  const s = Math.min((VW - L - R) / W, (VH - T - B) / H);
  const x0 = L + (VW - L - R - W * s) / 2, yF = T + (VH - T - B - H * s) / 2 + H * s;
  const P = (x) => x0 + x * s, Y = (y) => yF - y * s;
  let area = 0, mods = 0;
  const out = [];
  const el = (tag, attrs, cls) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (cls) n.setAttribute("class", cls);
    out.push(n); return n;
  };
  // retângulo em metros a partir do piso
  const box = (x, y, w, h, fill, cls = "m", count = true) => {
    el("rect", { x: P(x), y: Y(y + h), width: Math.max(1, w * s), height: Math.max(1, h * s), rx: 1.5, fill }, cls);
    if (count) area += w * h;
  };
  const line = (x1, y1, x2, y2, cls) => el("line", { x1: P(x1), y1: Y(y1), x2: P(x2), y2: Y(y2) }, cls);
  const pull = (x, y) => line(x, y, x, y + 0.12, "pull");
  const hpull = (x, y, w) => line(x + w * 0.3, y, x + w * 0.7, y, "pull");
  // fileira de módulos com portas e, se pedido, gavetas
  const row = (x, y, w, h, target, fill, opts = {}) => {
    const n = Math.max(1, Math.round(w / target)), mw = w / n;
    for (let i = 0; i < n; i++) {
      const mx = x + i * mw;
      mods++;
      if (opts.open && i === opts.open(n)) {
        box(mx, y, mw, h, fill);
        box(mx + 0.03, y + 0.03, mw - 0.06, h - 0.06, "", "open", false);
        for (let k = 1; k < 3; k++) line(mx + 0.03, y + (h * k) / 3, mx + mw - 0.03, y + (h * k) / 3, "gap");
        continue;
      }
      box(mx, y, mw, h, fill);
      if (opts.drawers && i % 2 === 1) {
        const dh = h / 3;
        for (let k = 1; k < 3; k++) line(mx, y + dh * k, mx + mw, y + dh * k, "gap");
        if (!has("Puxador cava/perfil")) for (let k = 0; k < 3; k++) hpull(mx, y + dh * k + dh - 0.06, mw);
      } else if (!has("Puxador cava/perfil")) {
        pull(i % 2 ? mx + 0.05 : mx + mw - 0.05, opts.pullHigh ? y + 0.06 : y + h - 0.2);
      } else {
        line(mx, y + h - 0.02, mx + mw, y + h - 0.02, "gap");
      }
    }
  };

  // parede, piso e cotas
  el("rect", { x: P(0), y: Y(H), width: W * s, height: H * s }, "wall");
  line(-0.15, 0, W + 0.15, 0, "floor");
  const wy = Y(H) - 18;
  el("path", { d: `M${P(0)} ${wy - 6}v12M${P(W)} ${wy - 6}v12M${P(0)} ${wy}H${P(W)}` }, "dim");
  el("text", { x: P(W / 2), y: wy - 6, "text-anchor": "middle" }, "dimt").textContent = c.sem ? "largura a medir" : `${fmt(W)} m`;
  const hx = P(W) + 20;
  el("path", { d: `M${hx - 6} ${Y(H)}h12M${hx - 6} ${Y(0)}h12M${hx} ${Y(H)}V${Y(0)}` }, "dim");
  const ht = el("text", { x: hx + 16, y: (Y(H) + Y(0)) / 2, "text-anchor": "middle", transform: `rotate(90 ${hx + 16} ${(Y(H) + Y(0)) / 2})` }, "dimt");
  ht.textContent = c.sem ? "a medir" : `${fmt(H)} m`;

  const A = c.a, Bc = c.b, ceil = has("Fechamento até o teto");
  const drawers = has("Gavetas com corrediça telescópica");
  const nichos = has("Nichos abertos");

  switch (c.tipo) {
    case "cozinha": case "lavanderia": case "comercial": {
      let w = W;
      if (has("Eletros embutidos") && W >= 1.8) { // torre quente
        const tx = W - 0.62;
        box(tx, 0.1, 0.62, Math.min(H, ceil ? H : 2.25) - 0.1, A); mods++;
        box(tx + 0.06, 0.95, 0.5, 0.48, "#2A2A2A", "tv", false);
        box(tx + 0.06, 1.5, 0.5, 0.36, "#2A2A2A", "tv", false);
        w = W - 0.62;
      }
      row(0, 0.1, w, 0.78, 0.6, Bc, { drawers, open: c.tipo === "lavanderia" ? () => 0 : null });
      el("rect", { x: P(0), y: Y(0.92), width: w * s, height: 0.04 * s }, "top");
      const top = Math.min(ceil ? H : 2.2, H - 0.02);
      row(0, 1.5, w, top - 1.5, 0.6, A, { pullHigh: true, open: nichos ? (n) => Math.floor(n / 2) : null });
      if (has("Iluminação LED")) line(0.05, 1.49, w - 0.05, 1.49, "led");
      break;
    }
    case "dormitorio": case "closet": {
      const top = ceil ? H : Math.min(H, 2.5);
      if (has("Portas de correr") && c.tipo === "dormitorio") {
        const n = W > 2.4 ? 3 : 2, dw = W / n;
        for (let i = 0; i < n; i++) {
          box(i * dw, 0.08, dw, top - 0.08, i === 1 && has("Espelho") ? "rgba(200,220,230,.45)" : (i % 2 ? Bc : A), i === 1 && has("Espelho") ? "mirror" : "m");
          mods++;
          line(i * dw + 0.06, 1, i * dw + 0.06, 1.4, "pull");
        }
      } else {
        row(0, 0.08, W, top - 0.08, c.tipo === "closet" ? 0.6 : 0.5, A, {
          open: c.tipo === "closet" || nichos ? (n) => (n > 2 ? 1 : -1) : null,
          drawers: false,
        });
        if (has("Espelho")) box(W / 2 - 0.22, 0.6, 0.44, 1.3, "rgba(200,220,230,.45)", "mirror", false);
        if (drawers) row(0, 0.08, Math.min(W, 1.2), 0.5, 0.6, Bc, { drawers: true });
      }
      if (has("Iluminação LED")) line(0.05, top - 0.03, W - 0.05, top - 0.03, "led");
      break;
    }
    case "sala": {
      row(0, 0.28, W, 0.5, 0.7, Bc, { drawers: drawers || true });
      const pw = W, ph = Math.min(H, ceil ? H : 2.3) - 0.78;
      box(0, 0.78, pw, ph, A);
      const tvw = Math.min(W * 0.55, 1.45), tvh = tvw * 0.56;
      box(W / 2 - tvw / 2, 1.05, tvw, tvh, "#111", "tv", false);
      if (nichos && W > 2.2) { box(0.1, 1.1, 0.4, 0.3, "", "open", false); box(W - 0.5, 1.1, 0.4, 0.3, "", "open", false); }
      if (has("Iluminação LED")) line(0.05, 0.79, W - 0.05, 0.79, "led");
      break;
    }
    case "jantar": {
      const tw = Math.min(W * 0.62, 2.2), tx = (W - tw) / 2;
      box(tx, 0.72, tw, 0.04, Bc); mods++;
      el("path", { d: `M${P(tx + 0.12)} ${Y(0.72)}L${P(tx + 0.3)} ${Y(0)}M${P(tx + 0.5)} ${Y(0.72)}L${P(tx + 0.3)} ${Y(0)}M${P(tx + tw - 0.12)} ${Y(0.72)}L${P(tx + tw - 0.3)} ${Y(0)}M${P(tx + tw - 0.5)} ${Y(0.72)}L${P(tx + tw - 0.3)} ${Y(0)}`, stroke: Bc, "stroke-width": Math.max(3, 0.06 * s), fill: "none" });
      if (W > 2.4) { row(W - Math.min(1.4, W * 0.3) - 0.05, 0.1, Math.min(1.4, W * 0.3), 0.75, 0.7, A, { drawers }); }
      if (has("Iluminação LED")) line(tx, 2.1, tx + tw, 2.1, "led");
      break;
    }
    case "office": {
      el("rect", { x: P(0), y: Y(0.75), width: W * s, height: 0.035 * s }, "top");
      row(W - 0.5, 0.05, 0.5, 0.68, 0.5, Bc, { drawers: true });
      const shelves = nichos ? [1.35, 1.75] : [1.45];
      shelves.forEach((y) => box(0.1, y, W - 0.2, 0.03, A));
      row(0, 2.0, W, Math.min(H, 2.4) - 2.0, 0.6, A, { pullHigh: true });
      if (has("Espelho")) box(0.25, 1.0, 0.45, 0.32, "rgba(200,220,230,.45)", "mirror", false);
      if (has("Iluminação LED")) line(0.1, 1.99, W - 0.1, 1.99, "led");
      break;
    }
    case "banheiro": {
      const vw = Math.min(W, 1.6);
      row(0, 0.35, vw, 0.5, 0.6, Bc, { drawers });
      el("rect", { x: P(0), y: Y(0.88), width: vw * s, height: 0.03 * s }, "top");
      box(vw * 0.15, 1.1, vw * 0.7, 0.75, "rgba(200,220,230,.45)", "mirror", false);
      if (W > vw + 0.5) row(vw + 0.1, 0.1, Math.min(0.45, W - vw - 0.15), Math.min(H, 2.2) - 0.1, 0.45, A, {});
      if (has("Iluminação LED")) line(vw * 0.15, 1.08, vw * 0.85, 1.08, "led");
      break;
    }
    default: {
      const top = Math.min(H, ceil ? H : 2.3);
      row(0, 0.1, W, 0.8, 0.8, Bc, { drawers });
      for (let x = 0; x < W - 0.01; x += W / Math.max(1, Math.round(W / 0.8))) {
        box(x + 0.02, 1.0, W / Math.max(1, Math.round(W / 0.8)) - 0.04, top - 1.0, "", "open", false);
      }
      [1.45, 1.9].forEach((y) => { if (y < top) line(0.05, y, W - 0.05, y, "gap"); });
    }
  }

  if (c.sem) el("text", { x: VW / 2, y: VH - 6, "text-anchor": "middle" }, "unknown").textContent = "medidas ilustrativas · medimos no local";

  svg.replaceChildren(...out);

  if (animate && hasGsap && !reduced) {
    gsap.from(svg.querySelectorAll(".m, .top, .tv, .mirror, .open, .led"), {
      opacity: 0, y: 14, duration: 0.5, stagger: 0.015, ease: "power3.out",
    });
  }
  return { area, mods };
}

const sim = (() => {
  const form = $("#sim");
  const steps = $$(".st", form);
  const stepper = $$("#stepper li");
  const svg = $("#elev");
  const num = String(Math.floor(1000 + Math.random() * 9000));
  const LABEL = {
    cozinha: "Cozinha", dormitorio: "Dormitório", closet: "Closet", sala: "Sala / painel", jantar: "Sala de jantar",
    office: "Home office", banheiro: "Banheiro", lavanderia: "Lavanderia", comercial: "Comercial", outro: "Outro",
  };
  const COM_FORMATO = ["cozinha", "closet", "lavanderia", "comercial"];
  const saved = [];
  let step = 0;
  let last = { area: 0, mods: 0 };

  $("#pNum").textContent = num;
  $("#pDate").textContent = new Date().toLocaleDateString("pt-BR");

  const val = (name) => form.querySelector(`[name="${name}"]:checked`)?.value || "";
  const itens = () => $$('[name="itens"]:checked', form).map((i) => i.value);

  function current() {
    const acab = form.querySelector('[name="acab"]:checked');
    return {
      tipo: val("tipo"),
      W: +$("#fW").value, H: +$("#fH").value,
      sem: $("#fSem").checked,
      formato: COM_FORMATO.includes(val("tipo")) ? val("formato") : "",
      acab: acab.value, a: acab.dataset.a, b: acab.dataset.b,
      padrao: val("padrao"), itens: itens(),
      obs: form.obs.value.trim(),
    };
  }

  function draw(animate) {
    const c = current();
    last = renderElev(svg, c, animate);
    updateStats(c);
  }

  function updateStats(c) {
    $("#pTipo").textContent = LABEL[c.tipo];
    $("#pW").textContent = c.sem ? "a medir" : `${fmt(c.W)} m`;
    $("#pH").textContent = c.sem ? "a medir" : `${fmt(c.H)} m`;
    $("#pA").textContent = c.sem ? "—" : `${fmt(last.area, 1)} m²`;
    $("#pM").textContent = last.mods || "—";
    const price = $("#pPrice");
    const all = [...saved, { ...c, area: last.area }];
    if (CONFIG.precoM2 && !all.some((x) => x.sem)) {
      const total = all.reduce((t, x) => t + x.area * (CONFIG.precoM2[x.padrao] || 0), 0);
      const lo = Math.round((total * 0.85) / 100) * 100, hi = Math.round((total * 1.15) / 100) * 100;
      price.hidden = false;
      price.textContent = `Estimativa: R$ ${lo.toLocaleString("pt-BR")} a R$ ${hi.toLocaleString("pt-BR")}`;
    } else price.hidden = true;
  }

  /* ----- lista de ambientes ----- */
  function renderList() {
    const ul = $("#pItems");
    ul.replaceChildren(...saved.map((a, i) => {
      const li = document.createElement("li");
      li.textContent = `${LABEL[a.tipo]}${a.sem ? "" : ` · ${fmt(a.W)} m`}`;
      const x = document.createElement("button");
      x.type = "button"; x.textContent = "✕"; x.setAttribute("aria-label", `Remover ${LABEL[a.tipo]}`);
      x.addEventListener("click", () => { saved.splice(i, 1); renderList(); updateStats(current()); });
      li.appendChild(x);
      return li;
    }));
    $("#pList").hidden = !saved.length;
  }

  /* ----- etapas ----- */
  function go(i) {
    step = Math.max(0, Math.min(3, i));
    steps.forEach((s, k) => s.classList.toggle("is-active", k === step));
    stepper.forEach((s, k) => { s.classList.toggle("is-on", k === step); s.classList.toggle("is-done", k < step); });
    $("#simBack").hidden = step === 0;
    $("#simNext").hidden = step === 3;
    $("#simSend").hidden = step !== 3;
    $("#simErr").textContent = "";
  }
  $("#simNext").addEventListener("click", () => go(step + 1));
  $("#simBack").addEventListener("click", () => go(step - 1));
  stepper.forEach((s, k) => { s.style.cursor = "pointer"; s.addEventListener("click", () => go(k)); });

  $("#addAmb").addEventListener("click", () => {
    const c = current();
    saved.push({ ...c, area: last.area, mods: last.mods });
    renderList();
    form.obs.value = "";
    $$('[name="itens"]', form).forEach((i) => (i.checked = false));
    go(0);
    draw(true);
    $(".sim__panel").scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  });

  /* ----- sliders ----- */
  const syncRange = (inp, out) => {
    const p = ((inp.value - inp.min) / (inp.max - inp.min)) * 100;
    inp.style.setProperty("--p", p + "%");
    out.textContent = `${fmt(+inp.value)} m`;
  };
  [["#fW", "#oW"], ["#fH", "#oH"]].forEach(([i, o]) => {
    const inp = $(i), out = $(o);
    syncRange(inp, out);
    inp.addEventListener("input", () => { syncRange(inp, out); draw(false); });
  });
  $("#fSem").addEventListener("change", (e) => {
    $("#fW").disabled = $("#fH").disabled = e.target.checked;
    draw(true);
  });

  form.addEventListener("change", (e) => {
    if (e.target.name === "tipo") {
      $("#formatoField").hidden = !COM_FORMATO.includes(e.target.value);
      draw(true);
    } else if (["acab", "itens", "padrao", "formato"].includes(e.target.name)) draw(e.target.name === "itens");
  });

  /* ----- envio ----- */
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const nome = form.nome.value.trim();
    if (nome.length < 2) {
      form.nome.classList.add("is-err");
      $("#simErr").textContent = "Coloque seu nome para a gente saber com quem está falando.";
      form.nome.focus();
      setTimeout(() => form.nome.classList.remove("is-err"), 500);
      return;
    }
    const ni = (v) => v || "não informado";
    const all = [...saved, { ...current(), area: last.area, mods: last.mods }];
    const blocos = all.map((a, i) => [
      `*Ambiente ${i + 1} · ${LABEL[a.tipo]}*`,
      a.sem ? "Medidas: a medir no local" : `Medidas: ${fmt(a.W)} m (largura) × ${fmt(a.H)} m (altura)${a.formato ? ` · Formato: ${a.formato}` : ""}`,
      `Acabamento: ${a.acab} · Padrão: ${a.padrao}`,
      `Itens: ${a.itens.length ? a.itens.join(", ") : "nenhum marcado"}`,
      a.obs ? `Obs.: ${a.obs}` : "",
      a.sem ? "" : `Simulação: fachada aprox. ${fmt(a.area, 1)} m² · ${a.mods} módulos`,
    ].filter(Boolean).join("\n"));
    const msg = [
      "Olá! Fiz a simulação de orçamento prévio no site da Martelaria Design.",
      "",
      `*ORÇAMENTO PRÉVIO Nº ${num}*`,
      `Nome: ${nome}`,
      `Bairro/cidade: ${ni(form.local.value.trim())}`,
      `Imóvel: ${ni(val("imovel"))} · ${ni(val("situacao"))}`,
      `Prazo: ${ni(val("prazo"))}`,
      `Projeto/planta: ${ni(val("planta"))}`,
      `Investimento previsto: ${ni(val("invest"))}`,
      `Total de ambientes: ${all.length}`,
      "",
      blocos.join("\n\n"),
    ].join("\n");
    window.open(waLink(msg), "_blank", "noopener");
  });
  form.nome.addEventListener("input", () => ($("#simErr").textContent = ""));

  draw(false);
  go(0);

  return {
    pick(tipo) {
      const r = form.querySelector(`[name="tipo"][value="${tipo}"]`);
      if (!r) return;
      r.checked = true;
      $("#formatoField").hidden = !COM_FORMATO.includes(tipo);
      go(1);
      draw(true);
    },
  };
})();

/* =========================================================
   DETALHES: lista de textos + zoom na foto até o ponto escolhido
   ========================================================= */
(() => {
  const photo = $("#anatPhoto"), stage = $("#anatStage");
  const pins = $$("#anatPhoto .pin"), items = $$("#anatList li");
  if (!pins.length || !stage) return;
  // zoom máximo em que a foto hd ainda aparece sem ser reampliada
  const Z = 1.8;
  let cur = -1, timer, auto = !reduced;

  const mark = (i) => {
    cur = i;
    pins.forEach((p, k) => p.classList.toggle("is-on", k === i));
    items.forEach((li, k) => li.classList.toggle("is-on", k === i));
  };
  // aproxima e centraliza o ponto, sem deixar aparecer borda vazia
  const zoomTo = (i) => {
    const s = pins[i].style;
    const x = parseFloat(s.getPropertyValue("--x")) / 100, y = parseFloat(s.getPropertyValue("--y")) / 100;
    const clamp = (v) => Math.max((1 - Z) * 100, Math.min(0, v));
    const tx = clamp(50 - Z * x * 100), ty = clamp(50 - Z * y * 100);
    stage.style.setProperty("--z", Z);
    stage.style.transform = `translate(${tx}%, ${ty}%) scale(${Z})`;
    photo.classList.add("is-zoom");
  };
  const reset = () => {
    stage.style.setProperty("--z", 1);
    stage.style.transform = "";
    photo.classList.remove("is-zoom");
  };
  const stop = () => { auto = false; clearInterval(timer); };
  const pick = (i) => {
    stop();
    if (i === cur && photo.classList.contains("is-zoom")) { reset(); return; }
    mark(i);
    zoomTo(i);
  };

  [...pins, ...items].forEach((el) => el.addEventListener("click", () => pick(+el.dataset.i)));
  $("#anatReset").addEventListener("click", () => { stop(); reset(); });
  // no celular, mexer nos cartões para o destaque automático
  photo.addEventListener("anat:stop", stop);

  mark(0);
  // enquanto ninguém mexe, só destaca os pontos em sequência (sem zoom)
  let vis = false;
  new IntersectionObserver(([en]) => (vis = en.isIntersecting), { threshold: 0.4 }).observe(photo);
  if (auto) timer = setInterval(() => { if (auto && vis) mark((cur + 1) % pins.length); }, 3400);
})();

/* ---------- Processo: parede medida e o mesmo painel desenhado ---------- */
[["#storyWall", []], ["#storyDraw", ["Gavetas com corrediça telescópica", "Nichos abertos", "Iluminação LED"]]].forEach(([sel, itens]) => {
  const svg = $(sel);
  if (svg) renderElev(svg, { tipo: "sala", W: 2.8, H: 2.6, sem: false, a: "#B98552", b: "#D8B48A", itens }, false);
});

/* =========================================================
   HERO: alterna os projetos em destaque
   ========================================================= */
(() => {
  const imgs = $$(".hero__img"), thumbs = $$("#heroThumbs button");
  if (!imgs.length) return;
  const DUR = 6000;
  let cur = 0, timer;
  const show = (i) => {
    cur = i;
    imgs.forEach((im, k) => im.classList.toggle("is-on", k === i));
    thumbs.forEach((t, k) => {
      t.classList.remove("is-on");
      if (k === i) { void t.offsetWidth; t.classList.add("is-on"); }
    });
    $("#heroCap").textContent = thumbs[i].dataset.cap;
    $("#heroAmb").textContent = thumbs[i].dataset.amb;
    $("#heroNum").textContent = String(i + 1).padStart(2, "0");
  };
  const next = () => show((cur + 1) % imgs.length);
  const start = () => { clearInterval(timer); if (!reduced) timer = setInterval(next, DUR); };
  document.documentElement.style.setProperty("--dur", DUR + "ms");
  thumbs.forEach((t, k) => t.addEventListener("click", () => { show(k); start(); }));
  $("#heroPrev").addEventListener("click", () => { show((cur - 1 + imgs.length) % imgs.length); start(); });
  $("#heroNext").addEventListener("click", () => { next(); start(); });
  start();
})();

/* =========================================================
   CELULAR: abas, folha "Mais", deslizar na capa e carrosséis
   ========================================================= */
if (isMobile) (() => {
  const smooth = reduced ? "auto" : "smooth";

  // índice do cartão alinhado ao início de um carrossel
  const nearest = (track, items) => {
    if (track.scrollLeft >= track.scrollWidth - track.clientWidth - 4) return items.length - 1;
    const left = track.getBoundingClientRect().left + parseFloat(getComputedStyle(track).paddingLeft);
    let best = 0, bd = Infinity;
    items.forEach((it, k) => { const d = Math.abs(it.getBoundingClientRect().left - left); if (d < bd) { bd = d; best = k; } });
    return best;
  };

  /* ----- abas: marcam a seção visível ----- */
  const tabs = $$(".tab[data-tab]");
  const TAB_OF = { inicio: "inicio", detalhes: "detalhes", projetos: "projetos", simulador: "simulador", processo: "mais", grupo: "mais", duvidas: "mais" };
  const setTab = (id) => tabs.forEach((t) => t.classList.toggle("is-on", t.dataset.tab === TAB_OF[id]));
  const spy = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) setTab(e.target.id); }), { rootMargin: "-40% 0px -55% 0px" });
  Object.keys(TAB_OF).forEach((id) => { const s = $("#" + id); if (s) spy.observe(s); });
  setTab("inicio");

  /* ----- folha "Mais" ----- */
  const sheet = $("#sheet"), more = $("#tabMore"), panel = $(".sheet__panel");
  const openSheet = (open) => {
    sheet.classList.toggle("is-open", open);
    sheet.setAttribute("aria-hidden", String(!open));
    more.setAttribute("aria-expanded", String(open));
    more.classList.toggle("is-open", open);
  };
  more.addEventListener("click", () => openSheet(!sheet.classList.contains("is-open")));
  $$("[data-close]", sheet).forEach((el) => el.addEventListener("click", () => openSheet(false)));
  $$(".sheet__panel a, .tabbar a").forEach((a) => a.addEventListener("click", () => openSheet(false)));
  addEventListener("keydown", (e) => { if (e.key === "Escape") openSheet(false); });
  // arrastar a folha para baixo fecha
  let y0 = null;
  panel.addEventListener("touchstart", (e) => (y0 = e.touches[0].clientY), { passive: true });
  panel.addEventListener("touchmove", (e) => {
    if (y0 === null) return;
    panel.style.transition = "none";
    panel.style.translate = `0 ${Math.max(0, e.touches[0].clientY - y0)}px`;
  }, { passive: true });
  panel.addEventListener("touchend", (e) => {
    if (y0 === null) return;
    const dy = e.changedTouches[0].clientY - y0;
    y0 = null;
    panel.style.transition = panel.style.translate = "";
    if (dy > 70) openSheet(false);
  });

  /* ----- capa: deslizar troca o projeto ----- */
  const hero = $(".hero");
  let sx = 0, sy = 0;
  hero.addEventListener("touchstart", (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  hero.addEventListener("touchend", (e) => {
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3) $(dx < 0 ? "#heroNext" : "#heroPrev").click();
  });

  /* ----- pontinhos dos carrosséis ----- */
  const dots = (track, items) => {
    if (!track || items.length < 2) return;
    const box = document.createElement("div");
    box.className = "mdots";
    box.setAttribute("aria-hidden", "true");
    const ds = items.map(() => box.appendChild(document.createElement("i")));
    track.after(box);
    const upd = () => { const i = nearest(track, items); ds.forEach((d, k) => d.classList.toggle("is-on", k === i)); };
    track.addEventListener("scroll", upd, { passive: true });
    upd();
  };
  dots($("#gal"), $$("#gal .g"));
  dots($("#procList"), $$("#procList li"));
  dots($(".group__grid"), $$(".gpanel"));

  /* ----- detalhes: cartões sincronizados com os pontos da foto ----- */
  const strip = $("#anatList"), cards = $$("#anatList li"), photo = $("#anatPhoto");
  if (strip && cards.length) {
    let progAt = 0, settle;
    const scrollToCard = (li) => {
      progAt = Date.now();
      const left = strip.scrollLeft + li.getBoundingClientRect().left - strip.getBoundingClientRect().left - parseFloat(getComputedStyle(strip).paddingLeft);
      strip.scrollTo({ left, behavior: smooth });
    };
    // ponto tocado ou destaque automático: o cartão correspondente vem para a vista
    new MutationObserver(() => { const on = cards.find((c) => c.classList.contains("is-on")); if (on) scrollToCard(on); })
      .observe(strip, { subtree: true, attributes: true, attributeFilter: ["class"] });
    strip.addEventListener("touchstart", () => photo.dispatchEvent(new Event("anat:stop")), { passive: true });
    // cartão arrastado até o início: aproxima o ponto dele na foto
    strip.addEventListener("scroll", () => {
      clearTimeout(settle);
      settle = setTimeout(() => {
        if (Date.now() - progAt < 900) return;
        const i = nearest(strip, cards);
        if (!cards[i].classList.contains("is-on")) cards[i].click();
      }, 140);
    }, { passive: true });
  }

  /* ----- simulador: cada passo começa no topo do painel ----- */
  const simPanel = $(".sim__panel");
  ["#simNext", "#simBack"].forEach((s) => $(s).addEventListener("click", () => {
    const top = simPanel.getBoundingClientRect().top, hdr = $("#header").offsetHeight;
    if (top < hdr) scrollTo({ top: scrollY + top - hdr - 8, behavior: smooth });
  }));
})();

/* =========================================================
   ANIMAÇÕES
   ========================================================= */
if (hasGsap && !reduced) {
  gsap.registerPlugin(ScrollTrigger);

  // hero: o texto entra e a foto revela da direita
  // espera as portas da entrada abrirem antes de animar a capa
  gsap.timeline({ defaults: { ease: "power3.out" }, delay: hasIntro ? INTRO_MS / 1000 - 0.15 : 0 })
    .from(".hero__media", { clipPath: "inset(0 0 0 100%)", duration: 1.4, ease: "power4.inOut" })
    .from(".hero__tag, .hero__title, .hero__lead, .hero__ctas", { y: 18, opacity: 0, duration: 0.8, stagger: 0.07 }, 0.2)
    .from(".hero__bar > *", { y: 16, opacity: 0, duration: 0.8, stagger: 0.1 }, 0.8);
  if (!isMobile) gsap.to(".hero__media", { yPercent: 8, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });

  // blocos que entram ao rolar
  $$(".head, .faq__side").forEach((h) => gsap.from(h.children, {
    y: 20, opacity: 0, duration: 0.8, stagger: 0.06,
    scrollTrigger: { trigger: h, start: "top 86%" },
  }));
  gsap.from("#anatPhoto", { y: 30, opacity: 0, duration: 0.9, scrollTrigger: { trigger: ".anat__grid", start: "top 84%" } });
  // só opacidade: os pontos usam translate/scale próprios para o zoom
  gsap.from("#anatPhoto .pin", { opacity: 0, duration: 0.5, stagger: 0.08, clearProps: "opacity", scrollTrigger: { trigger: ".anat__grid", start: "top 70%" } });
  gsap.from("#anatList, .ambs", { y: 16, opacity: 0, duration: 0.7, stagger: 0.1, scrollTrigger: { trigger: ".anat__grid", start: "top 80%" } });
  gsap.from("#gal .g", { y: 30, opacity: 0, duration: 0.8, stagger: 0.07, scrollTrigger: { trigger: "#gal", start: "top 84%" } });
  gsap.from(".gpanel", { y: 40, opacity: 0, duration: 0.9, stagger: 0.12, scrollTrigger: { trigger: ".group__grid", start: "top 86%" } });
  gsap.from(".acc details", { y: 14, opacity: 0, duration: 0.5, stagger: 0.05, scrollTrigger: { trigger: "#acc", start: "top 86%" } });
  gsap.from(".sim__panel, .sim__prev", { y: 30, opacity: 0, duration: 0.9, stagger: 0.1, scrollTrigger: { trigger: ".sim__grid", start: "top 86%" } });
  gsap.from(".final__in > *", { y: 24, opacity: 0, duration: 0.8, stagger: 0.1, scrollTrigger: { trigger: ".final", start: "top 82%" } });

  // processo: os quatro quadros entram em sequência, do traço ao móvel
  gsap.from("#procList li", { y: 30, opacity: 0, duration: 0.8, stagger: 0.12, scrollTrigger: { trigger: "#procList", start: "top 82%" } });

  addEventListener("load", () => ScrollTrigger.refresh());
}
