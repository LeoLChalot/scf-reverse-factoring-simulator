"use strict";

const state = {
  day: 0,
  cash: { supplier: 500000, bank: 2000000, buyer: 2000000 },
  invoices: [],
  nextInvoiceId: 1,
  programLimit: 1000000,
  current: null,
  pnl: { discount: 0, funding: 0 },
  done: false,
};

const INVOICE_SAMPLES = [
  { amount: 300000, dpoDays: 90, supplierName: "MécaPrécis" },
  { amount: 150000, dpoDays: 60, supplierName: "TextiPro" },
  { amount: 500000, dpoDays: 120, supplierName: "ChimiePlus" },
  { amount: 120000, dpoDays: 30, supplierName: "LogiTrans" },
];

const STEP_LABELS = {
  emitted: "📄 Facture émise",
  confirmed: "✅ Facture confirmée",
  offered: "📝 Offre de financement",
  decision: "⚖️ Votre décision",
  financed: "💸 Payé au fournisseur",
  declined: "🚫 Financement refusé",
  paid: "🏁 Remboursé à l'échéance",
};

function fmt(n) {
  return Math.round(n).toLocaleString("fr-FR") + " €";
}

function $ (id) { return document.getElementById(id); }

function financedOutstanding() {
  return state.invoices
    .filter(inv => inv.status === "financed")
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

  renderHoldings("holdings-supplier", ["emitted", "confirmed", "offered", "decision"].map(statusLabelFor).filter(Boolean));
  renderHoldings("holdings-bank", state.invoices.filter(i => i.status === "financed"));
  renderHoldings("holdings-buyer", state.invoices.filter(i => i.status === "confirmed" || i.status === "offered" || i.status === "decision" || i.status === "financed"));

  renderLedger();
  renderPnl();
}

function statusLabelFor(status) {
  return state.invoices.filter(i => i.status === status);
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
    const pl = inv.status === "paid" ? fmt(inv.pnl) : "—";
    tr.innerHTML = "<td>" + inv.id + "</td><td>" + fmt(inv.amount) +
      "</td><td>J+" + inv.dueInDays + "</td><td class='status-" + inv.status + "'>" +
      STEP_LABELS[inv.status] + "</td><td>" + pl + "</td>";
    body.appendChild(tr);
  });
}

function renderPnl() {
  const total = state.pnl.discount - state.pnl.funding;
  $("pnl-details").textContent =
    "Escompte encaissé : " + fmt(state.pnl.discount) +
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

function newInvoice() {
  if (state.nextInvoiceId > INVOICE_SAMPLES.length) {
    finishGame();
    return;
  }
  const sample = INVOICE_SAMPLES[state.nextInvoiceId - 1];
  const inv = {
    id: state.nextInvoiceId++,
    amount: sample.amount,
    dpoDays: sample.dpoDays,
    supplierName: sample.supplierName,
    status: "emitted",
    dueInDays: sample.dpoDays,
    pnl: 0,
  };
  state.invoices.push(inv);
  state.current = inv;
  stepEmission(inv);
}

function stepEmission(inv) {
  updateBoard();
  animateFlow("actor-supplier", "actor-buyer", "📄 Facture " + fmt(inv.amount));
  showStep(
    "Étape 1 — Le fournisseur facture",
    "<strong>" + inv.supplierName + "</strong> livre des marchandises à l'acheteur et émet une facture de " +
    fmt(inv.amount) + ", payable à " + inv.dpoDays + " jours (DPO de l'acheteur).<br><br>" +
    "Le fournisseur doit attendre l'échéance pour être payé — c'est son <strong>BFR</strong> (besoin en fonds de roulement).",
    [primaryButton("L'acheteur examine la facture", () => stepConfirmation(inv))]
  );
  showTip("Pour le fournisseur, un DPO long de 90 ou 120 jours est un vrai coût de trésorerie : il doit préfinancer sa production.");
}

function stepConfirmation(inv) {
  inv.status = "confirmed";
  inv.dueInDays = inv.dpoDays;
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
    const days = inv.dpoDays;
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
    "Montant : " + fmt(inv.amount) + " — Échéance : J+" + inv.dpoDays +
    " — Capacité restante du programme : " + fmt(remaining) + ".",
    [rateLabel, rate, info, warning, accept, decline].filter(Boolean)
  );
  showTip("Plus le taux d'escompte est haut, plus la banque gagne, mais moins l'intérêt est intéressant pour le fournisseur. Le spread = taux d'escompte − coût de financement de la banque.");
}

function stepFinancing(inv, discountRate, fundingRate) {
  const days = inv.dpoDays;
  const discount = inv.amount * discountRate / 100 * days / 360;
  const fundingCost = inv.amount * fundingRate / 100 * days / 360;
  inv.status = "financed";
  inv.discount = discount;
  inv.fundingCost = fundingCost;
  inv.pnl = discount - fundingCost;
  state.cash.bank -= inv.amount - discount;
  state.cash.supplier += inv.amount - discount;
  inv.dueInDays = days;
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
  state.day += inv.dpoDays;
  inv.status = "paid";
  state.cash.buyer -= inv.amount;
  state.cash.bank += inv.amount;
  state.pnl.discount += inv.discount;
  state.pnl.funding += inv.fundingCost;
  updateBoard();
  animateFlow("actor-buyer", "actor-bank", "🏁 " + fmt(inv.amount));
  showStep(
    "Étape 6 — Échéance",
    "L'acheteur vous paie le montant nominal : <strong>" + fmt(inv.amount) + "</strong>.<br><br>" +
    "P&L de la banque sur l'opération : escompte " + fmt(inv.discount) +
    " − coût de financement " + fmt(inv.fundingCost) + " = <strong>" + fmt(inv.pnl) + "</strong>.",
    [primaryButton("Facture suivante", nextOrEnd)]
  );
  showTip("Le remboursement ne dépend pas du fournisseur : c'est la confirmation de l'acheteur qui vous a sécurisé. C'est tout l'intérêt du reverse factoring.");
}

function nextOrEnd() {
  if (state.nextInvoiceId > INVOICE_SAMPLES.length) {
    finishGame();
  } else {
    newInvoice();
  }
}

function finishGame() {
  state.done = true;
  const total = state.pnl.discount - state.pnl.funding;
  showStep(
    "🎉 Partie terminée",
    "Vous avez traité un portefeuille de " + state.invoices.length + " factures.<br>" +
    "Escompte total : " + fmt(state.pnl.discount) + " — Coût de financement : " + fmt(state.pnl.funding) +
    " — <strong>Résultat net : " + fmt(total) + "</strong>.<br><br>" +
    "Ce que vous avez vu : le fournisseur est payé plus tôt, l'acheteur conserve son DPO, et la banque gagne un spread rémunérant le risque acheteur qu'elle porte entre le financement et l'échéance.",
    [primaryButton("Rejouer", () => location.reload())]
  );
}

function primaryButton(label, onClick) {
  const btn = document.createElement("button");
  btn.textContent = label;
  btn.addEventListener("click", onClick);
  return btn;
}

updateBoard();
newInvoice();
