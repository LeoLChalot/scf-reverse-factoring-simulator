import type { GameAction, GameState } from '../types';
import { fmt } from '../utils';

export interface StepAction {
  label: string;
  kind?: 'primary' | 'secondary';
  action: GameAction;
}

export interface StepContent {
  title: string;
  description: string;
  tip: string | null;
  showDecision: boolean;
  actions: StepAction[];
}

export function stepContent(state: GameState): StepContent {
  const inv = state.current;
  const otherMode = state.mode === 'payable' ? 'receivable' : 'payable';

  if (state.phase === 'finished') {
    const total = state.pnl.revenue - state.pnl.funding;
    const modeText =
      state.mode === 'payable'
        ? 'Dans le deal <strong>Payable</strong>, la banque finance l\'acheteur pour payer ses fournisseurs : le fournisseur est payé comptant, l\'acheteur rembourse principal + intérêts, et la banque porte un risque de crédit acheteur.'
        : 'Dans le deal <strong>Receivable</strong>, le fournisseur est payé en avance avec escompte, l\'acheteur paie le nominal à l\'échéance, et la banque porte le risque acheteur après confirmation des factures.';
    return {
      title: '🎉 Partie terminée',
      description:
        `Vous avez traité un portefeuille de ${state.invoices.length} factures.<br>` +
        `Revenus totaux : ${fmt(state.pnl.revenue)} — Coût de financement : ${fmt(state.pnl.funding)}` +
        ` — <strong>Résultat net : ${fmt(total)}</strong>.<br><br>${modeText}`,
      tip: null,
      showDecision: false,
      actions: [
        { label: 'Rejouer ce programme', action: { type: 'START_GAME', mode: state.mode } },
        { label: 'Basculer sur l\'autre programme', action: { type: 'START_GAME', mode: otherMode } },
      ],
    };
  }

  if (!inv) {
    return { title: '', description: '', tip: null, showDecision: false, actions: [] };
  }

  switch (state.phase) {
    case 'emission':
      return {
        title: 'Étape 1 — Le fournisseur facture',
        description:
          `<strong>${inv.supplierName}</strong> livre des marchandises à l'acheteur et émet une facture de ` +
          `${fmt(inv.amount)}, payable à ${inv.termsDays} jours${state.mode === 'receivable' ? ' (DPO de l\'acheteur)' : ''}.<br><br>` +
          (state.mode === 'receivable'
            ? 'Le fournisseur doit attendre l\'échéance pour être payé — c\'est son <strong>BFR</strong> (besoin en fonds de roulement).'
            : 'L\'acheteur aimerait payer comptant pour préserver sa relation fournisseur, mais cela plongerait sa trésorerie dans le rouge.'),
        tip:
          state.mode === 'receivable'
            ? 'Dans un deal <strong>Receivable</strong>, ce sont les <strong>fournisseurs (Sellers)</strong> qui demandent à être payés en avance lors de la validation de leurs factures avec l\'acheteur (Buyer).'
            : 'Dans un deal <strong>Payable</strong>, c\'est l\'<strong>acheteur (Buyer)</strong> qui demande des fonds à la banque pour payer ses fournisseurs (Sellers) : la banque finance le besoin de trésorerie de l\'acheteur.',
        showDecision: false,
        actions: [
          {
            label: state.mode === 'receivable' ? 'L\'acheteur examine la facture' : 'L\'acheteur examine ses options',
            action: { type: 'ADVANCE' },
          },
        ],
      };

    case 'confirmation':
      return {
        title: 'Étape 2 — Confirmation de l\'acheteur',
        description:
          `L'acheteur <strong>confirme la facture</strong> : il s'engage irrévocablement à payer ${fmt(inv.amount)}` +
          ' à l\'échéance, à qui que soit le bénéficiaire.<br><br>' +
          'C\'est la clé du reverse factoring : le risque change de nature. La banque ne porte plus un risque <strong>fournisseur</strong>, mais un risque <strong>acheteur</strong> — en général mieux noté.',
        tip: 'C\'est cette confirmation qui permet à la banque d\'offrir un taux d\'escompte bien plus bas que du factoring classique : le risque est celui de l\'acheteur, pas du fournisseur.',
        showDecision: false,
        actions: [
          { label: 'Le fournisseur propose la facture au financement', action: { type: 'ADVANCE' } },
        ],
      };

    case 'offer':
      return {
        title: 'Étape 3 — Offre de financement',
        description:
          `${inv.supplierName} propose la facture confirmée à la banque sur la plateforme du programme SCF.<br><br>` +
          'Vous devez maintenant décider : acceptez-vous de la financer, et à quel taux d\'escompte ?',
        tip: null,
        showDecision: false,
        actions: [{ label: 'Analyser l\'opportunité', action: { type: 'ADVANCE' } }],
      };

    case 'request':
      return {
        title: 'Étape 2 — Demande de fonds à la banque',
        description:
          `L'acheteur sollicite la banque dans le cadre de son programme <strong>Payable</strong> : il demande à emprunter ${fmt(inv.amount)}` +
          ` pour payer ${inv.supplierName} immédiatement, et rembourser à l'échéance initiale (J+${inv.termsDays}).<br><br>` +
          'Ici, la banque prête directement à l\'acheteur : elle porte un <strong>risque de crédit acheteur</strong>, pas un risque fournisseur.',
        tip: 'Différence clé avec le deal Receivable : il n\'y a pas d\'escompte retenu au fournisseur. La banque encaisse des <strong>intérêts</strong> versés par l\'acheteur, en plus du remboursement du principal.',
        showDecision: false,
        actions: [{ label: 'Analyser la demande', action: { type: 'ADVANCE' } }],
      };

    case 'decision':
      return {
        title:
          state.mode === 'payable'
            ? 'Étape 3 — Votre décision (vous êtes la banque)'
            : 'Étape 4 — Votre décision (vous êtes la banque)',
        description:
          state.mode === 'payable'
            ? `Montant demandé : ${fmt(inv.amount)} — Durée : J+${inv.termsDays}`
            : `Montant : ${fmt(inv.amount)} — Échéance : J+${inv.termsDays}`,
        tip:
          state.mode === 'payable'
            ? 'Vous prêtez sur la signature de l\'acheteur : le taux reflète son risque de crédit. Plus la durée est longue, plus les intérêts sont élevés.'
            : 'Plus le taux d\'escompte est haut, plus la banque gagne, mais moins l\'intérêt est intéressant pour le fournisseur. Le spread = taux d\'escompte − coût de financement de la banque.',
        showDecision: true,
        actions: [
          {
            label: state.mode === 'payable' ? 'Refuser le prêt' : 'Refuser le financement',
            kind: 'secondary',
            action: { type: 'DECLINE' },
          },
        ],
      };

    case 'financed':
      return {
        title: 'Étape 5 — Financement accordé',
        description:
          `Vous payez <strong>${fmt(inv.amount - inv.revenue)}</strong> à ${inv.supplierName}` +
          ` immédiatement, en retenant un escompte de ${fmt(inv.revenue)} sur ${inv.termsDays} jours.<br><br>` +
          `Le fournisseur est payé <strong>${inv.termsDays} jours plus tôt</strong> : son BFR disparaît. Vous devenez bénéficiaire de la facture à l'échéance.`,
        tip: 'Pour l\'acheteur, rien ne change : il paie toujours le montant nominal, mais à l\'échéance, à la banque au lieu du fournisseur.',
        showDecision: false,
        actions: [
          { label: `Avancer jusqu'à l'échéance (J+${inv.termsDays})`, action: { type: 'ADVANCE' } },
        ],
      };

    case 'maturity':
      return {
        title: 'Étape 6 — Échéance',
        description:
          `L'acheteur vous paie le montant nominal : <strong>${fmt(inv.amount)}</strong>.<br><br>` +
          `P&L de la banque sur l'opération : escompte ${fmt(inv.revenue)} − coût de financement ${fmt(inv.fundingCost)} = <strong>${fmt(inv.pnl)}</strong>.`,
        tip: 'Le remboursement ne dépend pas du fournisseur : c\'est la confirmation de l\'acheteur qui vous a sécurisé. C\'est tout l\'intérêt du reverse factoring.',
        showDecision: false,
        actions: [{ label: 'Facture suivante', action: { type: 'ADVANCE' } }],
      };

    case 'disbursed':
      return {
        title: 'Étape 4 — Fonds versés et fournisseur payé',
        description:
          `Vous prêtez <strong>${fmt(inv.amount)}</strong> à l'acheteur, qui paie immédiatement ${inv.supplierName}` +
          ` <strong>comptant</strong> (${fmt(inv.amount)}).<br><br>` +
          `Le fournisseur est payé ${inv.termsDays} jours plus tôt que l'échéance, sans escompte cette fois : c'est l'acheteur qui paiera les intérêts de ${fmt(inv.revenue)} à la banque à l'échéance.`,
        tip: 'Notez le double flux : banque → acheteur (prêt), puis acheteur → fournisseur (paiement). Dans le deal Receivable, la banque payait directement le fournisseur.',
        showDecision: false,
        actions: [
          { label: `Avancer jusqu'à l'échéance (J+${inv.termsDays})`, action: { type: 'ADVANCE' } },
        ],
      };

    case 'repayment':
      return {
        title: 'Étape 5 — Échéance : remboursement du prêt',
        description:
          `L'acheteur vous rembourse le principal <strong>${fmt(inv.amount)}</strong> plus les intérêts <strong>${fmt(inv.revenue)}</strong>, soit ${fmt(inv.amount + inv.revenue)}.<br><br>` +
          `P&L de la banque sur l'opération : intérêts ${fmt(inv.revenue)} − coût de financement ${fmt(inv.fundingCost)} = <strong>${fmt(inv.pnl)}</strong>.`,
        tip: 'Dans le deal Payable, le fournisseur est payé comptant et l\'acheteur transforme son délai de paiement en un crédit bancaire : la banque monetise le DPO de l\'acheteur.',
        showDecision: false,
        actions: [{ label: 'Facture suivante', action: { type: 'ADVANCE' } }],
      };

    case 'declined':
      return {
        title: state.mode === 'payable' ? 'Prêt refusé' : 'Financement refusé',
        description:
          state.mode === 'payable'
            ? `Vous ne prêtez pas à l'acheteur pour la facture #${inv.id}. L'acheteur puise dans sa propre trésorerie et paie quand même ${inv.supplierName} comptant : ${fmt(inv.amount)} sortent de sa caisse.`
            : `Vous ne financez pas la facture #${inv.id}. ${inv.supplierName} attendra l'échéance pour être payé directement par l'acheteur.`,
        tip: null,
        showDecision: false,
        actions: [{ label: 'Facture suivante', action: { type: 'ADVANCE' } }],
      };

    default:
      return { title: '', description: '', tip: null, showDecision: false, actions: [] };
  }
}
