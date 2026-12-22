/*
 * La caisse : un panier, puis un paiement par carte, en espèces ou réparti entre plusieurs moyens.
 *
 * Une ligne du panier est un produit { type: 'produit', code, nom, prix, quantite, choisi }
 * ou de l'énergie { type: 'carburant' | 'electricite', id, nom, unite, montant, quantite, choisi, pompe? }.
 * Le serveur recalcule chaque prix : ceux d'ici ne servent qu'à l'affichage.
 */

const CLE_PANIER = 'panier_caisse';

let catalogue = {};     // Les produits par code
let energies  = [];
let panier    = lirePanier();
let retires   = [];     // Les articles retirés du panier en cours
let paiement  = null;   // { parts: { cce, cb, especes }, etapes, rendu, vente } pendant un paiement

ecouter({
    scanner: ({ code }) => ajouterProduit(code),
    plein_en_caisse: ({ plein }) => {
        panier.push({ type: 'carburant', unite: 'L', choisi: true, ...plein, nom: `Borne ${plein.pompe} : ${plein.nom}` });
        actualiser();
    },
    paiement_ok: ({ demandeur }) => { if (demandeur === 'caisse' && paiement) etapeSuivante(); },
    paiement_refuse: ({ demandeur, message }) => {
        if (demandeur === 'caisse' && paiement) {
            paiement = null;
            alert(`Paiement refusé : ${message}`);
        }
    },
    catalogue_modifie: chargerCatalogue,
});

document.addEventListener('DOMContentLoaded', () => {
    chargerCatalogue();
    actualiser();
});

function lirePanier() {
    try {
        return JSON.parse(localStorage.getItem(CLE_PANIER)) ?? [];
    } catch {
        return [];
    }
}

function chargerCatalogue() {
    lire('catalogue', 'produits').then(({ produits }) => {
        catalogue = Object.fromEntries(produits.map((p) => [p.code, { type: 'produit', code: p.code, nom: p.libelle, prix: Number(p.prix) }]));
    });
    lire('catalogue', 'energies').then((reponse) => { energies = reponse.energies; });
}

/* ------------------------------------------------------------------ panier */

const choisis = () => panier.filter((ligne) => ligne.choisi);
const montantDe = (ligne) => (ligne.type === 'produit' ? ligne.prix * ligne.quantite : ligne.montant);
const totalDe = (lignes) => enCentimes(lignes.reduce((total, ligne) => total + montantDe(ligne), 0)) / 100;
const energieDe = (lignes) => totalDe(lignes.filter((ligne) => ligne.type !== 'produit'));

function ajouterProduit(code) {
    if (!catalogue[code]) return false;
    const deja = panier.find((ligne) => ligne.code === code);
    if (deja) deja.quantite++;
    else panier.push({ ...catalogue[code], quantite: 1, choisi: true });
    actualiser();
    return true;
}

function actualiser() {
    localStorage.setItem(CLE_PANIER, JSON.stringify(panier));
    elt('panier-list').innerHTML = panier.map((ligne, i) => `
        <div class="product-row ${ligne.choisi ? '' : 'deselected'}">
            <span class="col-name">${echapper(ligne.nom)}</span>
            <span class="col-price">${euros(ligne.type === 'produit' ? ligne.prix : ligne.montant)}</span>
            <span class="col-check"><input type="checkbox" ${ligne.choisi ? 'checked' : ''} onchange="toggleSelect(${i})"></span>
            <span class="col-qty">${ligne.type === 'produit'
                ? `<input type="number" value="${ligne.quantite}" min="1" onchange="updateQty(${i}, this.value)">`
                : `${ligne.quantite} ${ligne.unite}`}</span>
            <span class="col-del"><button class="btn-trash" onclick="removeItem(${i})"><i class="fas fa-times"></i></button></span>
        </div>`).join('');

    const lignes = choisis();
    elt('total-display').innerText = euros(totalDe(lignes));
    ['btn-pay-cb', 'btn-pay-cash', 'btn-pay-mixte'].forEach((id) => { elt(id).disabled = lignes.length === 0; });
    // La carte cliente ne paie que de l'énergie
    elt('btn-pay-cce').disabled = lignes.length === 0 || lignes.some((ligne) => ligne.type === 'produit');
}

window.toggleSelect = function(i) {
    panier[i].choisi = !panier[i].choisi;
    actualiser();
};

window.updateQty = function(i, valeur) {
    panier[i].quantite = Math.max(1, parseInt(valeur, 10) || 1);
    actualiser();
};

let aRetirer = null;

window.removeItem = function(i) {
    aRetirer = i;
    const modal = elt('modal-confirm-del-panier');
    modal.style.display = 'flex';
    modal.classList.remove('hidden');
    setTimeout(() => { modal.querySelector('.modal-box').style.transform = 'scale(1)'; }, 10);
};

window.confirmRemoveItem = function() {
    if (aRetirer !== null) retirer(...panier.splice(aRetirer, 1));
    cancelRemoveItem();
    actualiser();
};

window.cancelRemoveItem = function() {
    aRetirer = null;
    const modal = elt('modal-confirm-del-panier');
    modal.querySelector('.modal-box').style.transform = 'scale(0.9)';
    setTimeout(() => {
        modal.classList.add('hidden');
        modal.style.display = 'none';
    }, 200);
};

/** Un plein retourne à sa borne, qui attend toujours son paiement. Le reste va dans l'historique. */
function retirer(ligne) {
    if (ligne.pompe) diffuser('pompe_rendue', { pompe: ligne.pompe });
    else retires.push(ligne);
}

elt('btn-new-basket').addEventListener('click', () => {
    if (confirm('Vider entièrement le panier ?')) {
        panier.forEach(retirer);
        panier = [];
        retires = [];
        actualiser();
    }
});

window.ouvrirHistorique = function() {
    elt('liste-historique').innerHTML = retires.map((ligne, i) => `
        <div class="historique-item" style="display: flex; align-items: center; justify-content: space-between; padding: 10px 0; border-bottom: 1px dashed #ccc;">
            <div style="flex: 1;">
                <span style="color: #7f8c8d;"><i class="fas fa-times-circle" style="color:#e74c3c; margin-right:5px;"></i> ${echapper(ligne.nom)} (x${ligne.quantite})</span><br>
                <strong style="color: #2c3e50;">${euros(montantDe(ligne))}</strong>
            </div>
            <button onclick="restaurerItem(${i})" title="Restaurer dans le panier" style="background: #27ae60; color: white; border: none; border-radius: 4px; padding: 6px 12px; cursor: pointer; font-weight: bold;"><i class="fas fa-undo"></i></button>
        </div>`).reverse().join('') || '<div class="historique-vide">Aucun article n\'a été retiré du panier en cours.</div>';
    ouvrir('modal-historique');
};

window.fermerHistorique = () => fermer('modal-historique');

window.restaurerItem = function(i) {
    const [ligne] = retires.splice(i, 1);
    const deja = ligne.type === 'produit' && panier.find((autre) => autre.code === ligne.code);
    if (deja) deja.quantite += ligne.quantite;
    else panier.push({ ...ligne, choisi: true });
    actualiser();
    if (retires.length) ouvrirHistorique();
    else fermerHistorique();
};

/* ------------------------------------------------------- code manuel et énergie */

window.closeModal = fermer;

elt('btn-manual-code').addEventListener('click', () => {
    ouvrir('modal-input');
    elt('manual-code-input').value = '';
    elt('manual-code-input').focus();
});

window.validateManual = function() {
    if (ajouterProduit(elt('manual-code-input').value.trim())) fermer('modal-input');
    else alert('Code introuvable.');
};

window.openFuelModal = function() {
    elt('fuel-type').replaceChildren(...energies.map((e, i) =>
        new Option(`${e.type === 'carburant' ? '⛽' : '⚡'} ${e.nom} (${e.prix.toFixed(2)} €/${e.unite})`, i)));
    elt('fuel-amount').value = '';
    updateFuelParams();
    ouvrir('modal-fuel');
};

window.updateFuelParams = function() {
    const energie = energies[elt('fuel-type').value];
    elt('fuel-error-msg').style.display = 'none';
    elt('fuel-min-livrable-info').style.display = energie?.minimum > 0 ? 'block' : 'none';
    elt('fuel-min-livrable-val').innerText = `${energie?.minimum} L`;
};

window.validateFuel = function() {
    const { type, id, nom, unite, prix, minimum } = energies[elt('fuel-type').value] ?? {};
    const montant = enCentimes(elt('fuel-amount').value) / 100;
    if (!type || !(montant > 0)) return;
    if (montant / prix < minimum) {
        elt('fuel-error-msg').innerText = `⛔ Minimum ${minimum} L requis, soit ${euros(minimum * prix)}`;
        elt('fuel-error-msg').style.display = 'block';
        return;
    }
    panier.push({ type, id, nom, unite, montant, quantite: enCentimes(montant / prix) / 100, choisi: true });
    actualiser();
    fermer('modal-fuel');
};

/* ------------------------------------------------------------------ paiement */

window.initiatePayment = function(mode) {
    const total = totalDe(choisis());
    if (total > 0) lancerPaiement({ cb: 0, cce: 0, especes: 0, [{ CB: 'cb', CCE: 'cce', CASH: 'especes' }[mode]]: total });
};

/** Chaque moyen est encaissé à son tour, puis la vente est enregistrée d'un bloc. */
function lancerPaiement(parts) {
    paiement = { parts, etapes: ['cce', 'cb', 'especes'].filter((moyen) => parts[moyen] > 0), rendu: 0 };
    demanderEtape();
}

function demanderEtape() {
    const [moyen] = paiement.etapes;
    if (moyen === 'especes') ouvrirEspeces(paiement.parts.especes);
    else diffuser('payer', { moyen, montant: paiement.parts[moyen], demandeur: 'caisse' });
}

function etapeSuivante() {
    paiement.etapes.shift();
    if (paiement.etapes.length) demanderEtape();
    else enregistrerVente();
}

async function enregistrerVente() {
    const { parts, rendu } = paiement;
    const lignes = choisis();
    paiement = null;
    try {
        await faire('ventes', 'encaisser', {
            panier: lignes.map(({ type, code, id, quantite, montant, pompe }) => ({ type, code, id, quantite, montant, pompe })),
            paiements: parts,
            pompe: lignes.find((ligne) => ligne.pompe)?.pompe,
        });
    } catch (erreur) {
        alert(`La vente n'est pas enregistrée. ${erreur.message}`);
        return;
    }
    lignes.filter((ligne) => ligne.pompe).forEach(({ pompe }) => diffuser('pompe_payee', { pompe }));
    diffuser('ventes_modifiees');
    preparerTicket(lignes, parts, rendu);
    panier = panier.filter((ligne) => !lignes.includes(ligne));
    retires = [];
    actualiser();
    ouvrir('modal-print');
}

/* --- Espèces --- */

const COUPURES = [20000, 10000, 5000, 2000, 1000, 500, 200, 100, 50, 20, 10, 5, 2, 1];

function ouvrirEspeces(montant) {
    elt('cash-total-display').innerText = euros(montant);
    elt('input-montant-donne').value = '';
    elt('rendu-details').innerHTML = '';
    activer('btn-valider-especes', false, '#27ae60');
    ouvrir('modal-cash');
}

window.fermerEspeces = function() {
    paiement = null;
    fermer('modal-cash');
};

function activer(id, actif, couleur) {
    Object.assign(elt(id), { disabled: !actif });
    Object.assign(elt(id).style, { background: actif ? couleur : '#95a5a6', cursor: actif ? 'pointer' : 'not-allowed' });
}

window.calculerRendu = function() {
    const donne = enCentimes(elt('input-montant-donne').value);
    const reste = donne - enCentimes(paiement.parts.especes);
    paiement.rendu = Math.max(0, reste) / 100;
    activer('btn-valider-especes', reste >= 0, '#27ae60');
    elt('rendu-details').innerHTML = reste < 0
        ? `<div style="color:#c0392b; font-weight:bold;">Montant insuffisant. Il manque ${euros(-reste / 100)}</div>`
        : `<div style="color:#27ae60; font-weight:bold; font-size:1.2em; margin-bottom:10px;">À rendre : ${euros(reste / 100)}</div>${monnaie(reste)}`;
};

/** Rend la monnaie avec le moins de coupures possible, en partant des plus grosses. */
function monnaie(centimes) {
    const lignes = COUPURES.flatMap((valeur) => {
        const nombre = Math.floor(centimes / valeur);
        centimes %= valeur;
        const nom = valeur >= 500 ? 'billet' : 'pièce';
        return nombre ? `<li><strong>${nombre}</strong> ${nom}${nombre > 1 ? 's' : ''} de ${valeur >= 100 ? `${valeur / 100} €` : `${valeur} c`}</li>` : [];
    });
    return lignes.length
        ? `<ul style="padding-left:20px; margin:0; font-size:1.1em; line-height:1.5;">${lignes.join('')}</ul>`
        : '<div style="color:#27ae60; font-weight:bold;">Le compte est bon, rien à rendre.</div>';
}

window.validerPaiementEspeces = function() {
    fermer('modal-cash');
    etapeSuivante();
};

/* --- Paiement réparti entre plusieurs moyens --- */

const MOYENS = ['cce', 'cb', 'especes'];
const part = (moyen) => Math.max(0, enCentimes(elt(`split-${moyen}`).value) || 0);

window.openSplitModal = function() {
    const energie = energieDe(choisis()) > 0;
    elt('split-row-cce').style.display = energie ? 'flex' : 'none';
    elt('split-cce-info').style.display = energie ? 'block' : 'none';
    elt('split-total-display').innerText = euros(totalDe(choisis()));
    MOYENS.forEach((moyen) => { elt(`split-${moyen}`).value = 0; });
    updateSplitRemainder();
    ouvrir('modal-split');
};

window.closeSplitModal = () => fermer('modal-split');

window.updateSplitRemainder = function() {
    const reste = enCentimes(totalDe(choisis())) - MOYENS.reduce((somme, moyen) => somme + part(moyen), 0);
    elt('split-remainder').innerText = euros(reste / 100);
    elt('split-remainder').style.color = reste === 0 ? '#27ae60' : '#e74c3c';
    elt('split-error').style.display = 'none';
    activer('btn-valider-split', reste === 0, '#8e44ad');
};

/** Met tout ce qui reste sur un moyen. */
window.setSplitRemainder = function(moyen) {
    const autres = MOYENS.filter((autre) => autre !== moyen).reduce((somme, autre) => somme + part(autre), 0);
    const reste = Math.max(0, enCentimes(totalDe(choisis())) - autres);
    elt(`split-${moyen}`).value = (moyen === 'cce' ? Math.min(reste, enCentimes(energieDe(choisis()))) : reste) / 100;
    updateSplitRemainder();
};

window.validateSplitPayment = function() {
    const energie = energieDe(choisis());
    if (part('cce') > enCentimes(energie)) {
        elt('split-error').innerText = `⛔ La carte cliente ne paie que l'énergie : ${euros(energie)} au plus.`;
        elt('split-error').style.display = 'block';
        return;
    }
    closeSplitModal();
    lancerPaiement(Object.fromEntries(MOYENS.map((moyen) => [moyen, part(moyen) / 100])));
};

/* ------------------------------------------------------------------ ticket */

function preparerTicket(lignes, parts, rendu) {
    const noms = { cce: 'Carte cliente', cb: 'Carte bancaire', especes: 'Espèces' };
    const moyens = MOYENS.filter((moyen) => parts[moyen] > 0);
    elt('r-items').innerHTML = lignes.map((ligne) => `
        <div style="display:flex; justify-content:space-between; font-size:12px; margin-bottom:5px;"><span>${echapper(ligne.nom)}</span><strong>${euros(montantDe(ligne))}</strong></div>`).join('');
    elt('r-total').innerText = euros(totalDe(lignes));
    elt('r-mode').innerText = moyens.map((moyen) => (moyens.length > 1 ? `${noms[moyen]} ${euros(parts[moyen])}` : noms[moyen])).join(' + ')
        + (rendu > 0 ? ` (rendu : ${euros(rendu)})` : '');
    elt('r-date').innerText = new Date().toLocaleString('fr-FR');
}

window.finTransaction = () => fermer('modal-print');

window.lancerSequenceImpression = function() {
    fermer('modal-print');
    ouvrir('receipt-anim-container');
    setTimeout(() => elt('printable-area').classList.add('anim-print'), 50);
    setTimeout(() => {
        window.print();
        elt('printable-area').classList.remove('anim-print');
        fermer('receipt-anim-container');
    }, 2500);
};
