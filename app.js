"use strict";

const MODE_RECEIVABLE = "receivable";
const MODE_PAYABLE = "payable";

const RECEIVABLE_SAMPLES = [
  { amount: 300000, termsDays: 90, supplierName: "MécaPrécis" },
  { amount: 150000, termsDays: 60, supplierName: "TextiPro" },
  { amount: 500000, termsDays: 120, supplierName: "ChimiePlus" },
  { amount: 120000, termsDays: 30, supplierName: "LogiTrans" },
];

const PAYABLE_SAMPLES = [
  { amount: 250000, termsDays: 30, supplierName: "MécaPrécis" },
  { amount: 800000, termsDays: 45, supplierName: "ChimiePlus" },
  { amount: 400000, termsDays: 60, supplierName: "LogiTrans" },
  { amount: 900000, termsDays: 90, supplierName: "TextiPro" },
];

const RECEIVABLE_LABELS = {
  emitted: "📄 Facture émise",
  confirmed: "✅ Facture confirmée",
  offered: "📝 Offre de financement",
  decision: "⚖️ Votre décision",
  financed: "💸 Payé au fournisseur",
  declined: "🚫 Financement refusé",
  paid: "🏁 Remboursé à l'échéance",
};

const PAYABLE_LABELS = {
  emitted: "📄 Facture émise",
  requested: "🤝 Demande de fonds",
  decision: "⚖️ Votre décision",
  disbursed: "💸 Fonds versés à l'acheteur",
  declined: "🚫 Financement refusé",
  repaid: "🏁 Remboursé par l'acheteur",
};

let state;

function initialState(mode) {
  return {
    mode: mode,
    day: 0,
    cash: { supplier: 500000, bank: 2000000, buyer: 2000000 },
    invoices: [],
    nextInvoiceId: 1,
    programLimit: 2000000,
    current: null,
    pnl: { revenue: 0, funding: 0 },
  };
}

function labels() {
  return state.mode === MODE_PAYABLE ? PAYABLE_LABELS : RECEIVABLE_LABELS;
}

function samples() {
  return state.mode === MODE_PAYABLE ? PAYABLE_SAMPLES : RECEIVABLE_SAMPLES;
}

function fmt(n) {
  return Math.round(n).toLocaleString("fr-FR") + " €";
}

function $(id) { return document.getElementById(id); }

function financedOutstanding() {
  const statuses = state.mode === MODE_PAYABLE ? ["disbursed"] : ["financed"];
  return state.invoices
    .filter(inv => statuses.includes(inv.status))
    .reduce((sum, inv) => sum + inv.amount, 0);
}

function updateBoard() {
  $("cash-supplier").querySelector("span").textContent = fmt(state.cash.supplier);
  $("cash-bank").querySelector("span").textContent = fmt(state.cash.bank);
  $("cash-buyer").querySelector("span").textContent = fmt(state.cash.buyer);

  const outstanding = financedOutstanding();
  $("limit-display").textContent =
    "Limite du programme : " + fmt(state.programLimit) +
    " — Utilisé : " + fmt(outstanding) +
    " (" + Math.round(outstanding / state.programLimit * 100) + "%)";

  if (state.mode === MODE_PAYABLE) {
    renderHoldings("holdings-supplier", state.invoices.filter(i => ["emitted", "requested", "decision"].includes(i.status)));
    renderHoldings("holdings-bank", state.invoices.filter(i => i.status === "disbursed"));
    renderHoldings("holdings-buyer", state.invoices.filter(i => i.status === "disbursed"));
  } else {
    renderHoldings("holdings-supplier", state.invoices.filter(i => ["emitted", "confirmed", "offered", "decision", "declined"].includes(i.status)));
    renderHoldings("holdings-bank", state.invoices.filter(i => i.status === "financed"));
    renderHoldings("holdings-buyer", state.invoices.filter(i => ["confirmed", "offered", "decision", "financed"].includes(i.status)));
  }

  renderLedger();
  renderPnl();
}

function renderHoldings(id, items) {
  const ul = $(id);
  ul.innerHTML = "";
  items.forEach(inv => {
    const li = document.createElement("li");
    li.textContent = "Facture #" + inv.id + " — " + fmt(inv.amount) +
      " (échéance J+" + inv.dueInDays + ")";
    ul.appendChild(li);
  });
}

function renderLedger() {
  const body = $("ledger-body");
  body.innerHTML = "";
  state.invoices.forEach(inv => {
    const tr = document.createElement("tr");
    const done = state.mode === MODE_PAYABLE ? inv.status === "repaid" : inv.status === "paid";
    const pl = done ? fmt(inv.pnl) : "—";
    tr.innerHTML = "<td>" + inv.id + "</td><td>" + fmt(inv.amount) +
      "</td><td>J+" + inv.dueInDays + "</td><td class='status-" + inv.status + "'>" +
      labels()[inv.status] + "</td><td>" + pl + "</td>";
    body.appendChild(tr);
  });
}

function renderPnl() {
  const total = state.pnl.revenue - state.pnl.funding;
  const revenueLabel = state.mode === MODE_PAYABLE ? "Intérêts encaissés" : "Escompte encaissé";
  $("pnl-details").textContent =
    revenueLabel + " : " + fmt(state.pnl.revenue) +
    " — Coût de financement estimé : " + fmt(state.pnl.funding);
  const el = $("pnl-total");
  el.textContent = "Résultat net : " + fmt(total);
  el.className = total >= 0 ? "positive" : "negative";
}

function animateFlow(fromId, toId, label) {
  const from = $(fromId).getBoundingClientRect();
  const to = $(toId).getBoundingClientRect();
  const board = $("board").getBoundingClientRect();
  const el = document.createElement("div");
  el.className = "flow";
  el.textContent = label;
  const x0 = from.left + from.width / 2 - board.left;
  const y0 = from.top + from.height / 2 - board.top;
  const x1 = to.left + to.width / 2 - board.left;
  const y1 = to.top + to.height / 2 - board.top;
  el.style.left = x0 + "px";
  el.style.top = y0 + "px";
  el.style.setProperty("--dx", (x1 - x0) + "px");
  el.style.setProperty("--dy", (y1 - y0) + "px");
  $("flow-layer").appendChild(el);
  setTimeout(() => el.remove(), 1700);
}

function showTip(html) {
  const tip = $("tip");
  tip.innerHTML = html;
  tip.classList.remove("hidden");
}

function showStep(title, description, actions) {
  $("step-title").textContent = title;
  $("step-description").innerHTML = description;
  const box = $("step-actions");
  box.innerHTML = "";
  actions.forEach(a => box.appendChild(a));
}

function primaryButton(label, onClick) {
  const btn = document.createElement("button");
  btn.textContent = label;
  btn.addEventListener("click", onClick);
  return btn;
}

function newInvoice() {
  const pool = samples();
  if (state.nextInvoiceId > pool.length) {
    finishGame();
    return;
  }
  const sample = pool[state.nextInvoiceId - 1];
  const inv = {
    id: state.nextInvoiceId++,
    amount: sample.amount,
    termsDays: sample.termsDays,
    supplierName: sample.supplierName,
    status: "emitted",
    dueInDays: sample.termsDays,
    pnl: 0,
  };
  state.invoices.push(inv);
  state.current = inv;
  if (state.mode === MODE_PAYABLE) {
    stepEmissionPayable(inv);
  } else {
    stepEmissionReceivable(inv);
  }
}

function nextOrEnd() {
  if (state.nextInvoiceId > samples().length) {
    finishGame();
  } else {
    newInvoice();
  }
}

/* ================= Mode Deal RECEIVABLE ================= */

function stepEmissionReceivable(inv) {
  updateBoard();
  animateFlow("actor-supplier", "actor-buyer", "📄 Facture " + fmt(inv.amount));
  showStep(
    "Étape 1 — Le fournisseur facture",
    "<strong>" + inv.supplierName + "</strong> livre des marchandises à l'acheteur et émet une facture de " +
    fmt(inv.amount) + ", payable à " + inv.termsDays + " jours (DPO de l'acheteur).<br><br>" +
    "Le fournisseur doit attendre l'échéance pour être payé — c'est son <strong>BFR</strong> (besoin en fonds de roulement).",
    [primaryButton("L'acheteur examine la facture", () => stepConfirmation(inv))]
  );
  showTip("Dans un deal <strong>Receivable</strong>, ce sont les <strong>fournisseurs (Sellers)</strong> qui demandent à être payés en avance lors de la validation de leurs factures avec l'acheteur (Buyer).");
}

function stepConfirmation(inv) {
  inv.status = "confirmed";
  updateBoard();
  showStep(
    "Étape 2 — Confirmation de l'acheteur",
    "L'acheteur <strong>confirme la facture</strong> : il s'engage irrévocablement à payer " +
    fmt(inv.amount) + " à l'échéance, à qui que soit le bénéficiaire.<br><br>" +
    "C'est la clé du reverse factoring : le risque change de nature. La banque ne porte plus un risque <strong>fournisseur</strong>, mais un risque <strong>acheteur</strong> — en général mieux noté.",
    [primaryButton("Le fournisseur propose la facture au financement", () => stepOffer(inv))]
  );
  showTip("C'est cette confirmation qui permet à la banque d'offrir un taux d'escompte bien plus bas que du factoring classique : le risque est celui de l'acheteur, pas du fournisseur.");
}

function stepOffer(inv) {
  inv.status = "offered";
  updateBoard();
  showStep(
    "Étape 3 — Offre de financement",
    inv.supplierName + " propose la facture confirmée à la banque sur la plateforme du programme SCF.<br><br>" +
    "Vous devez maintenant décider : acceptez-vous de la financer, et à quel taux d'escompte ?",
    [primaryButton("Analyser l'opportunité", () => stepDecision(inv))]
  );
}

function stepDecision(inv) {
  inv.status = "decision";
  updateBoard();

  const outstanding = financedOutstanding();
  const remaining = state.programLimit - outstanding;
  const overLimit = inv.amount > remaining;

  const rateLabel = document.createElement("label");
  rateLabel.textContent = "Taux d'escompte annuel : ";

  const rateValue = document.createElement("span");
  rateValue.textContent = "3,0 %";
  rateLabel.appendChild(rateValue);

  const rate = document.createElement("input");
  rate.type = "range";
  rate.min = 1;
  rate.max = 8;
  rate.step = 0.25;
  rate.value = 3;

  const fundingRate = 1.5;
  const info = document.createElement("p");
  const refreshInfo = () => {
    rateValue.textContent = Number(rate.value).toLocaleString("fr-FR") + " %";
    const days = inv.termsDays;
    const discount = inv.amount * rate.value / 100 * days / 360;
    const cost = inv.amount * fundingRate / 100 * days / 360;
    info.innerHTML = "Escompte retenu sur " + days + " jours : <strong>" + fmt(discount) +
      "</strong> (le fournisseur reçoit " + fmt(inv.amount - discount) + ").<br>" +
      "Votre coût de financement estimé (" + fundingRate.toLocaleString("fr-FR") + " %) : " + fmt(cost) +
      " — Spread attendu : <strong>" + fmt(discount - cost) + "</strong>.";
  };
  refreshInfo();
  rate.addEventListener("input", refreshInfo);

  const warning = document.createElement("p");
  if (overLimit) {
    warning.innerHTML = "<strong style='color:#e74c3c'>⚠️ Limite du programme dépassée : il reste " +
      fmt(remaining) + " de capacité. Vous ne pouvez financer que partiellement.</strong>";
  }

  const accept = primaryButton("Financer la facture", () => {
    if (overLimit) {
      showTip("Refus automatique : le montant dépasse la capacité restante du programme. La gestion des limites est le nerf de la guerre en SCF.");
      return;
    }
    stepFinancing(inv, Number(rate.value), fundingRate);
  });

  const decline = document.createElement("button");
  decline.className = "decline";
  decline.textContent = "Refuser le financement";
  decline.addEventListener("click", () => stepDecline(inv));

  showStep(
    "Étape 4 — Votre décision (vous êtes la banque)",
    "Montant : " + fmt(inv.amount) + " — Échéance : J+" + inv.termsDays +
    " — Capacité restante du programme : " + fmt(remaining) + ".",
    [rateLabel, rate, info, warning, accept, decline].filter(Boolean)
  );
  showTip("Plus le taux d'escompte est haut, plus la banque gagne, mais moins l'intérêt est intéressant pour le fournisseur. Le spread = taux d'escompte − coût de financement de la banque.");
}

function stepFinancing(inv, discountRate, fundingRate) {
  const days = inv.termsDays;
  const discount = inv.amount * discountRate / 100 * days / 360;
  const fundingCost = inv.amount * fundingRate / 100 * days / 360;
  inv.status = "financed";
  inv.revenue = discount;
  inv.fundingCost = fundingCost;
  inv.pnl = discount - fundingCost;
  state.cash.bank -= inv.amount - discount;
  state.cash.supplier += inv.amount - discount;
  updateBoard();
  animateFlow("actor-bank", "actor-supplier", "💸 " + fmt(inv.amount - discount));
  showStep(
    "Étape 5 — Financement accordé",
    "Vous payez <strong>" + fmt(inv.amount - discount) + "</strong> à " + inv.supplierName +
    " immédiatement, en retenant un escompte de " + fmt(discount) + " (" +
    discountRate.toLocaleString("fr-FR") + " % sur " + days + " jours).<br><br>" +
    "Le fournisseur est payé <strong>" + days + " jours plus tôt</strong> : son BFR disparaît. Vous devenez bénéficiaire de la facture à l'échéance.",
    [primaryButton("Avancer jusqu'à l'échéance (J+" + days + ")", () => stepMaturity(inv))]
  );
  showTip("Pour l'acheteur, rien ne change : il paie toujours le montant nominal, mais à l'échéance, à la banque au lieu du fournisseur.");
}

function stepDecline(inv) {
  inv.status = "declined";
  updateBoard();
  showStep(
    "Financement refusé",
    "Vous ne financez pas la facture #" + inv.id + ". " + inv.supplierName +
    " attendra l'échéance pour être payé directement par l'acheteur.",
    [primaryButton("Facture suivante", nextOrEnd)]
  );
}

function stepMaturity(inv) {
  state.day += inv.termsDays;
  inv.status = "paid";
  state.cash.buyer -= inv.amount;
  state.cash.bank += inv.amount;
  state.pnl.revenue += inv.revenue;
  state.pnl.funding += inv.fundingCost;
  updateBoard();
  animateFlow("actor-buyer", "actor-bank", "🏁 " + fmt(inv.amount));
  showStep(
    "Étape 6 — Échéance",
    "L'acheteur vous paie le montant nominal : <strong>" + fmt(inv.amount) + "</strong>.<br><br>" +
    "P&L de la banque sur l'opération : escompte " + fmt(inv.revenue) +
    " − coût de financement " + fmt(inv.fundingCost) + " = <strong>" + fmt(inv.pnl) + "</strong>.",
    [primaryButton("Facture suivante", nextOrEnd)]
  );
  showTip("Le remboursement ne dépend pas du fournisseur : c'est la confirmation de l'acheteur qui vous a sécurisé. C'est tout l'intérêt du reverse factoring.");
}

/* ================= Mode Deal PAYABLE ================= */

function stepEmissionPayable(inv) {
  updateBoard();
  animateFlow("actor-supplier", "actor-buyer", "📄 Facture " + fmt(inv.amount));
  showStep(
    "Étape 1 — Le fournisseur facture",
    "<strong>" + inv.supplierName + "</strong> livre des marchandises à l'acheteur et émet une facture de " +
    fmt(inv.amount) + ", payable à " + inv.termsDays + " jours.<br><br>" +
    "L'acheteur aimerait payer comptant pour préserver sa relation fournisseur, mais cela plongerait sa trésorerie dans le rouge.",
    [primaryButton("L'acheteur examine ses options", () => stepRequest(inv))]
  );
  showTip("Dans un deal <strong>Payable</strong>, c'est l'<strong>acheteur (Buyer)</strong> qui demande des fonds à la banque pour payer ses fournisseurs (Sellers) : la banque finance le besoin de trésorerie de l'acheteur.");
}

function stepRequest(inv) {
  inv.status = "requested";
  updateBoard();
  showStep(
    "Étape 2 — Demande de fonds à la banque",
    "L'acheteur sollicite la banque dans le cadre de son programme <strong>Payable</strong> : il demande à emprunter " +
    fmt(inv.amount) + " pour payer " + inv.supplierName + " immédiatement, et rembourser à l'échéance initiale (J+" +
    inv.termsDays + ").<br><br>" +
    "Ici, la banque prête directement à l'acheteur : elle porte un <strong>risque de crédit acheteur</strong>, pas un risque fournisseur.",
    [primaryButton("Analyser la demande", () => stepDecisionPayable(inv))]
  );
  showTip("Différence clé avec le deal Receivable : il n'y a pas d'escompte retenu au fournisseur. La banque encaisse des <strong>intérêts</strong> versés par l'acheteur, en plus du remboursement du principal.");
}

function stepDecisionPayable(inv) {
  inv.status = "decision";
  updateBoard();

  const outstanding = financedOutstanding();
  const remaining = state.programLimit - outstanding;
  const overLimit = inv.amount > remaining;

  const rateLabel = document.createElement("label");
  rateLabel.textContent = "Taux d'intérêt annuel : ";

  const rateValue = document.createElement("span");
  rateValue.textContent = "3,5 %";
  rateLabel.appendChild(rateValue);

  const rate = document.createElement("input");
  rate.type = "range";
  rate.min = 1.5;
  rate.max = 8;
  rate.step = 0.25;
  rate.value = 3.5;

  const fundingRate = 1.5;
  const info = document.createElement("p");
  const refreshInfo = () => {
    rateValue.textContent = Number(rate.value).toLocaleString("fr-FR") + " %";
    const days = inv.termsDays;
    const interest = inv.amount * rate.value / 100 * days / 360;
    const cost = inv.amount * fundingRate / 100 * days / 360;
    info.innerHTML = "Intérêts sur " + days + " jours : <strong>" + fmt(interest) +
      "</strong> (l'acheteur remboursera " + fmt(inv.amount + interest) + ").<br>" +
      "Votre coût de financement estimé (" + fundingRate.toLocaleString("fr-FR") + " %) : " + fmt(cost) +
      " — Spread attendu : <strong>" + fmt(interest - cost) + "</strong>.";
  };
  refreshInfo();
  rate.addEventListener("input", refreshInfo);

  const warning = document.createElement("p");
  if (overLimit) {
    warning.innerHTML = "<strong style='color:#e74c3c'>⚠️ Limite du programme dépassée : il reste " +
      fmt(remaining) + " de capacité. Vous ne pouvez prêter que partiellement.</strong>";
  }

  const accept = primaryButton("Prêter les fonds à l'acheteur", () => {
    if (overLimit) {
      showTip("Refus automatique : le montant dépasse la capacité restante du programme. La gestion des limites est le nerf de la guerre en SCF.");
      return;
    }
    stepDisbursement(inv, Number(rate.value), fundingRate);
  });

  const decline = document.createElement("button");
  decline.className = "decline";
  decline.textContent = "Refuser le prêt";
  decline.addEventListener("click", () => stepDeclinePayable(inv));

  showStep(
    "Étape 3 — Votre décision (vous êtes la banque)",
    "Montant demandé : " + fmt(inv.amount) + " — Durée : J+" + inv.termsDays +
    " — Capacité restante du programme : " + fmt(remaining) + ".",
    [rateLabel, rate, info, warning, accept, decline].filter(Boolean)
  );
  showTip("Vous prêtez sur la signature de l'acheteur : le taux reflète son risque de crédit. Plus la durée est longue, plus les intérêts sont élevés.");
}

function stepDisbursement(inv, interestRate, fundingRate) {
  const days = inv.termsDays;
  const interest = inv.amount * interestRate / 100 * days / 360;
  const fundingCost = inv.amount * fundingRate / 100 * days / 360;
  inv.status = "disbursed";
  inv.revenue = interest;
  inv.fundingCost = fundingCost;
  inv.pnl = interest - fundingCost;
  state.cash.bank -= inv.amount;
  state.cash.buyer += inv.amount;
  state.cash.buyer -= inv.amount;
  state.cash.supplier += inv.amount;
  updateBoard();
  animateFlow("actor-bank", "actor-buyer", "💸 Prêt " + fmt(inv.amount));
  setTimeout(() => animateFlow("actor-buyer", "actor-supplier", "💸 Paiement " + fmt(inv.amount)), 850);
  showStep(
    "Étape 4 — Fonds versés et fournisseur payé",
    "Vous prêtez <strong>" + fmt(inv.amount) + "</strong> à l'acheteur, qui paie immédiatement " +
    inv.supplierName + " <strong>comptant</strong> (" + fmt(inv.amount) + ").<br><br>" +
    "Le fournisseur est payé " + (days - 0) + " jours plus tôt que l'échéance, sans escompte cette fois : c'est l'acheteur qui paiera les intérêts de " + fmt(interest) +
    " à la banque à l'échéance.",
    [primaryButton("Avancer jusqu'à l'échéance (J+" + days + ")", () => stepRepayment(inv))]
  );
  showTip("Notez le double flux : banque → acheteur (prêt), puis acheteur → fournisseur (paiement). Dans le deal Receivable, la banque payait directement le fournisseur.");
}

function stepDeclinePayable(inv) {
  inv.status = "declined";
  state.cash.buyer -= inv.amount;
  state.cash.supplier += inv.amount;
  updateBoard();
  showStep(
    "Prêt refusé",
    "Vous ne prêtez pas à l'acheteur pour la facture #" + inv.id + ". L'acheteur puise dans sa propre trésorerie et paie quand même " +
    inv.supplierName + " comptant : " + fmt(inv.amount) + " sortent de sa caisse.",
    [primaryButton("Facture suivante", nextOrEnd)]
  );
}

function stepRepayment(inv) {
  state.day += inv.termsDays;
  inv.status = "repaid";
  const repayment = inv.amount + inv.revenue;
  state.cash.buyer -= repayment;
  state.cash.bank += repayment;
  state.pnl.revenue += inv.revenue;
  state.pnl.funding += inv.fundingCost;
  updateBoard();
  animateFlow("actor-buyer", "actor-bank", "🏁 " + fmt(repayment));
  showStep(
    "Étape 5 — Échéance : remboursement du prêt",
    "L'acheteur vous rembourse le principal <strong>" + fmt(inv.amount) + "</strong> plus les intérêts <strong>" +
    fmt(inv.revenue) + "</strong>, soit " + fmt(repayment) + ".<br><br>" +
    "P&L de la banque sur l'opération : intérêts " + fmt(inv.revenue) +
    " − coût de financement " + fmt(inv.fundingCost) + " = <strong>" + fmt(inv.pnl) + "</strong>.",
    [primaryButton("Facture suivante", nextOrEnd)]
  );
  showTip("Dans le deal Payable, le fournisseur est payé comptant et l'acheteur transforme son délai de paiement en un crédit bancaire : la banque monetise le DPO de l'acheteur.");
}

/* ================= Fin de partie et switch ================= */

function finishGame() {
  const total = state.pnl.revenue - state.pnl.funding;
  const modeText = state.mode === MODE_PAYABLE
    ? "Dans le deal <strong>Payable</strong>, la banque finance l'acheteur pour payer ses fournisseurs : le fournisseur est payé comptant, l'acheteur rembourse principal + intérêts, et la banque porte un risque de crédit acheteur."
    : "Dans le deal <strong>Receivable</strong>, le fournisseur est payé en avance avec escompte, l'acheteur paie le nominal à l'échéance, et la banque porte le risque acheteur après confirmation des factures.";
  showStep(
    "🎉 Partie terminée",
    "Vous avez traité un portefeuille de " + state.invoices.length + " factures.<br>" +
    "Revenus totaux : " + fmt(state.pnl.revenue) + " — Coût de financement : " + fmt(state.pnl.funding) +
    " — <strong>Résultat net : " + fmt(total) + "</strong>.<br><br>" + modeText,
    [
      primaryButton("Rejouer ce programme", () => startGame(state.mode)),
      primaryButton("Basculer sur l'autre programme", () =>
        startGame(state.mode === MODE_PAYABLE ? MODE_RECEIVABLE : MODE_PAYABLE)),
    ]
  );
}

function startGame(mode) {
  state = initialState(mode);
  $("switch-receivable").classList.toggle("active", mode === MODE_RECEIVABLE);
  $("switch-payable").classList.toggle("active", mode === MODE_PAYABLE);
  $("tip").classList.add("hidden");
  updateBoard();
  newInvoice();
}

$("switch-receivable").addEventListener("click", () => {
  if (state.mode !== MODE_RECEIVABLE) startGame(MODE_RECEIVABLE);
});
$("switch-payable").addEventListener("click", () => {
  if (state.mode !== MODE_PAYABLE) startGame(MODE_PAYABLE);
});

startGame(MODE_RECEIVABLE);
