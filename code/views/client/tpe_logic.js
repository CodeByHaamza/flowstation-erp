/*
 * Le terminal de paiement seul, avec un clavier, une carte bancaire et un lecteur de cartes clients.
 * Il encaisse un montant, recharge une carte cliente, ou débloque une pompe de l'automate.
 */

const ESSAIS_CB = 3;

let operation = null;    // { nom: 'caisse' | 'recharge' | 'automate', montant }
let carte = null;        // null, { moyen: 'cb' } ou { moyen: 'cce', numero }
let saisie = null;       // null, { titre, valider } : ce qu'on tape au clavier
let code = '';
let essais = 0;
let pompeOuverte = false;

const ecran = (html) => { elt('screen-content').innerHTML = html; };
const pause = (secondes) => new Promise((fini) => { setTimeout(fini, secondes * 1000); });

document.addEventListener('DOMContentLoaded', async () => {
    const { energies } = await lire('catalogue', 'energies');
    elt('carburant').replaceChildren(...energies.filter((e) => e.type === 'carburant' && e.disponible).map((e) => new Option(`${e.nom} (${e.prix.toFixed(2)} €/L)`, e.id)));
});

function lancer(nom, montant, consigne) {
    if (operation || pompeOuverte) {
        ecran('OPÉRATION<br>EN COURS');
    } else if (nom !== 'automate' && !(montant > 0)) {
        alert('Montant invalide.');
    } else {
        operation = { nom, montant };
        ecran(consigne);
    }
}

window.demarrerPaiementCaisse = function() {
    const montant = enCentimes(elt('montant-sig').value) / 100;
    lancer('caisse', montant, `À PAYER : ${euros(montant)}<br>INSÉRER CB OU<br>SCANNER CCE`);
};

window.preparerRechargeCCE = async function() {
    const montant = enCentimes(elt('montant-recharge').value) / 100;
    const { minimum } = await lire('tarifs', 'fidelite');
    if (montant < minimum) alert(`Le minimum pour recharger une carte cliente est de ${euros(minimum)}.`);
    else lancer('recharge', montant, `RECHARGE : ${euros(montant)}<br>SCANNER CCE`);
};

window.activerModeAutomate = () => lancer('automate', 0, 'PAIEMENT 24/24<br>INSÉRER CB OU<br>SCANNER CCE');

window.envoyerMontantFinal = async function() {
    if (!pompeOuverte) return alert('La pompe n\'est pas activée.');
    try {
        const plein = await faire('automate', 'terminer', { quantite: Number(elt('litres-pris').value) });
        pompeOuverte = false;
        await finir(`${plein.quantite} L<br>PAYÉ : ${euros(plein.montant)}<br>BONNE ROUTE !`);
    } catch (erreur) {
        alert(erreur.message);
    }
};

/** Termine l'opération, laisse lire le résultat, puis remet le terminal en veille. */
async function finir(message) {
    operation = saisie = null;
    if (carte?.moyen !== 'cb') carte = null;
    ecran(message);
    await pause(4);
    if (!operation && !pompeOuverte) ecran(carte ? 'RETIRER CARTE' : 'EN ATTENTE...');
}

/* ------------------------------------------------------------------ cartes */

window.gererCarte = async function() {
    if (carte?.moyen === 'cb') {
        poserCB(false);
        carte = null;
        if (operation) finir('ANNULÉ');
        else ecran(pompeOuverte ? 'SERVEZ-VOUS<br>⛽' : 'AU REVOIR');
        return;
    }
    if (!operation || carte) return alert('Choisissez d\'abord une opération à gauche.');
    if (operation.nom === 'recharge') return alert('Pour une recharge, scannez la carte cliente.');
    poserCB(true);
    carte = { moyen: 'cb' };
    essais = 0;
    ecran('LECTURE PUCE...');
    await pause(1);
    if (carte?.moyen === 'cb' && operation) demander('CODE CB :', payerParCB);
};

function poserCB(inseree) {
    const dessin = elt('fake-card'), bouton = elt('btn-insert-remove');
    bouton.innerText = inseree ? '👇 RETIRER CB' : '👆 INSÉRER CB';
    bouton.style.background = inseree ? '#e74c3c' : '#ff9800';
    dessin.classList.toggle(inseree ? 'visible' : 'inserted', inseree);
    setTimeout(() => dessin.classList.toggle(inseree ? 'inserted' : 'visible', inseree), inseree ? 100 : 800);
}

window.scannerCarteCCE = async function() {
    if (!operation || carte) return alert(carte ? 'Une carte est déjà lue.' : 'Choisissez d\'abord une opération à gauche.');
    const numero = prompt('Numéro de la carte cliente :', '1')?.trim();
    if (!numero) return;
    elt('laser').classList.add('active');
    setTimeout(() => elt('laser').classList.remove('active'), 1000);
    ecran('LECTURE CCE...');
    try {
        const { sans_code: sansCode } = await lire('cartes', 'etat', { carte: numero });
        carte = { moyen: 'cce', numero };
        if (sansCode) demander('CRÉER UN CODE :', confirmerNouveauCode);
        else demander('CODE CCE :', payerParCCE);
    } catch (erreur) {
        finir(ecranRefus(erreur));
    }
};

/* ------------------------------------------------------------------ clavier */

function demander(titre, valider) {
    saisie = { titre, valider };
    code = '';
    ecran(`${titre}<br>_ _ _ _`);
}

window.pressKey = function(chiffre) {
    if (!saisie || code.length === 4) return;
    code += chiffre;
    ecran(`${saisie.titre}<br>${'*'.repeat(code.length)}`);
};

window.actionCancel = function() {
    if (operation) finir('ANNULÉ');
};

window.actionValider = async function() {
    if (!saisie || code.length !== 4) return;
    const { titre, valider } = saisie;
    saisie = null;
    ecran('VÉRIFICATION...');
    try {
        await valider(code);
    } catch (erreur) {
        essais++;
        if (erreur.motif !== 'code') finir(ecranRefus(erreur));
        else if (carte?.moyen === 'cb' && essais >= ESSAIS_CB) finir('CARTE REFUSÉE');
        else demander(`CODE FAUX<br>${titre.replace(/^CODE FAUX<br>/, '')}`, valider);
    }
};

/* ------------------------------------------------------------------ opérations */

async function payerParCB(codeCB) {
    if (operation.nom === 'automate') {
        await ouvrirPompe({ moyen: 'cb', code: codeCB });
        return;
    }
    await faire('banque', 'payer', { code: codeCB, montant: operation.montant });
    finir('PAIEMENT ACCEPTÉ<br>RETIRER CARTE');
}

async function payerParCCE(codeCCE) {
    const { nom, montant } = operation;
    const acces = { carte: carte.numero, code: codeCCE };
    if (nom === 'automate') {
        await ouvrirPompe({ moyen: 'cce', ...acces });
    } else if (nom === 'recharge') {
        const { solde, bonus } = await faire('cartes', 'crediter', { ...acces, montant });
        finir(`RECHARGE OK${bonus > 0 ? `<br>BONUS : ${euros(bonus)}` : ''}<br>SOLDE : ${euros(solde)}`);
    } else {
        const { solde } = await faire('cartes', 'debiter', { ...acces, montant });
        finir(`PAIEMENT ACCEPTÉ<br>RESTE : ${euros(solde)}`);
    }
}

async function ouvrirPompe(paiement) {
    await faire('automate', 'payer', { type: 'carburant', id: Number(elt('carburant').value), ...paiement });
    pompeOuverte = true;
    operation = null;
    if (carte.moyen === 'cce') carte = null;
    ecran(carte ? 'AUTORISATION OK<br>RETIRER CARTE' : 'SERVEZ-VOUS<br>⛽');
}

async function confirmerNouveauCode(choisi) {
    demander('CONFIRMER :', async (confirme) => {
        if (choisi !== confirme) {
            finir('CODES DIFFÉRENTS');
            return;
        }
        await faire('cartes', 'definir_code', { carte: carte.numero, code: choisi });
        carte = null;
        ecran('CODE ENREGISTRÉ<br>RESCANNER LA CCE');
    });
}
