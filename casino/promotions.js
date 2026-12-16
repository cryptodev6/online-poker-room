/*
  VOSS Casino · promociones — FUENTE ÚNICA.
  Todo lo que la página muestra sobre bonos (hero, franja superior, ruleta de
  bienvenida, sportsbook, ventanas, catálogo, condiciones) sale de aquí.

  REGLAS
  - Una promoción solo se publica si validatePromo() la aprueba
    (status "active", verified true, importes numéricos coherentes, no vencida).
  - Los campos en null se muestran como "consulta las condiciones": nunca se
    inventan cifras. Completa wageringX (veces el bono) y expires (AAAA-MM-DD)
    en cuanto estén definidos.
  - Cada porcentaje pertenece a un solo producto: casino ≠ deportes.

  Datos confirmados por el propietario (16/12/2026):
    Casino:   bono de US$100 · depósito mínimo US$100 · depósito máximo US$500
    Deportes: bono del 100% · depósito mínimo US$100 · depósito máximo US$500
*/
window.VOSS_PROMOS = Object.freeze([
  {
    id: "casino-welcome-100",
    product: "casino",
    kind: "amount",            // importe fijo
    value: 100,                // US$
    currency: "USD",
    minDeposit: 100,
    maxDeposit: 500,
    maxBonus: 100,
    wageringX: null,           // requisito de apuesta: pendiente de publicar
    expires: null,             // vencimiento: pendiente de publicar
    status: "active",
    verified: true,
    title: "Bono de bienvenida",
    short: "US$100 de bono en tu primer depósito",
    terms: [
      "Válido en el primer depósito elegible desde US$100 hasta US$500.",
      "Importe del bono: US$100.",
      "Sujeto a depósito elegible, verificación de la cuenta y condiciones de la promoción.",
      "Solo para mayores de 18 años. Un bono por persona."
    ],
    visuals: { hero: "assets/blackjack.webp", wheel: "assets/bonus-wheel.webp", accent: "#f4cb73" }
  },
  {
    id: "sports-welcome-100",
    product: "sports",
    kind: "percent",
    value: 100,                // % del depósito
    currency: "USD",
    minDeposit: 100,
    maxDeposit: 500,
    maxBonus: 500,             // 100% del depósito máximo elegible (US$500)
    wageringX: null,
    expires: null,
    status: "active",
    verified: true,
    title: "Bono deportivo",
    short: "100% de bono en tu primer depósito deportivo",
    terms: [
      "Válido en el primer depósito elegible para deportes desde US$100 hasta US$500.",
      "Bono del 100% del depósito, hasta US$500.",
      "Sujeto a depósito elegible, verificación de la cuenta y condiciones de la promoción.",
      "Solo para mayores de 18 años. Un bono por persona."
    ],
    visuals: { hero: "assets/sports.webp", accent: "#3aa0ff" }
  }
]);

window.VOSS_PROMO = (() => {
  const usd = (n) => "US$" + Number(n).toLocaleString("en-US", { maximumFractionDigits: 0 });
  function validatePromo(p) {
    const errors = [];
    if (!p || typeof p !== "object") return ["sin datos"];
    if (p.status !== "active") errors.push("status");
    if (p.verified !== true) errors.push("verified");
    if (!["casino", "sports"].includes(p.product)) errors.push("product");
    if (!["amount", "percent"].includes(p.kind)) errors.push("kind");
    if (!(p.value > 0)) errors.push("value");
    if (!(p.minDeposit > 0) || !(p.maxDeposit >= p.minDeposit)) errors.push("deposit range");
    if (!(p.maxBonus > 0)) errors.push("maxBonus");
    if (p.kind === "percent" && p.maxBonus > p.maxDeposit * p.value / 100) errors.push("maxBonus > % del depósito máximo");
    if (p.kind === "amount" && p.maxBonus !== p.value) errors.push("maxBonus ≠ importe");
    if (p.expires && new Date(p.expires + "T23:59:59-05:00") < new Date()) errors.push("vencida");
    return errors;
  }
  const all = window.VOSS_PROMOS.filter((p) => {
    const e = validatePromo(p);
    if (e.length) console.warn("[VOSS promo] no publicada:", p && p.id, e.join(", "));
    return !e.length;
  });
  const byProduct = (product) => all.find((p) => p.product === product) || null;
  const headline = (p) => (p.kind === "amount" ? usd(p.value) : p.value + "%");
  const conditions = (p) => {
    const rows = [
      ["Depósito mínimo", usd(p.minDeposit)],
      ["Depósito máximo elegible", usd(p.maxDeposit)],
      ["Bono máximo", usd(p.maxBonus)],
      ["Requisito de apuesta", p.wageringX ? `${p.wageringX}× el bono` : "Consulta las condiciones antes de depositar"],
      ["Vigencia", p.expires ? new Date(p.expires + "T12:00:00-05:00").toLocaleDateString("es-PE", { day: "numeric", month: "long", year: "numeric" }) : "Consulta las condiciones antes de depositar"]
    ];
    return rows;
  };
  const depositHref = (p) => "/payment/" + (p ? "?promo=" + encodeURIComponent(p.id) : "");
  return Object.freeze({ all, byProduct, headline, conditions, depositHref, usd, validatePromo });
})();
