/**
 * code/views/interne/employe/scan/scan_logic.js
 * Module de caisse — Scan et paiement des articles
 *
 * Ce module gère le flux de vente complet pour l'employé :
 *   1. Réception des codes-barres (via HW_SCAN depuis le dashboard ou saisie manuelle)
 *   2. Construction du panier (produits boutique + carburant + électricité)
 *   3. Sélection du mode de paiement (CB / CCE / Espèces / Mixte)
 *   4. Communication avec le TPE virtuel via postMessage
 *   5. Enregistrement de la transaction via create_transaction.php
 *   6. Génération et impression du ticket de caisse
 *
 * Communications postMessage :
 *   Reçoit  ← HW_SCAN          : code-barre scanné par le hardware virtuel
 *   Reçoit  ← ADD_MANUAL_PUMP  : ajout d'un plein de pompe (depuis module Pompes)
 *   Reçoit  ← PAYMENT_SUCCESS  : paiement validé par le TPE virtuel
 *   Reçoit  ← PAYMENT_FAILED   : paiement refusé
 *   Envoie  → START_PAYMENT    : demande au dashboard d'activer le TPE
 *   Envoie  → FREE_PUMP        : libère une pompe après paiement
 *   Envoie  → RELOAD_TRANSACTIONS : rafraîchit le module transactions
 *
 * Persistence :
 *   Le panier est sauvegardé dans localStorage ("mon_panier_scan")
 *   pour résister aux rechargements d'iFrame.
 */

// ─── ÉTAT DU PANIER ────────────────────────────────────────────────────────────
let productsDB = {};  // Cache produits : { code → { code, name, price, icon } }
let cart = JSON.parse(localStorage.getItem('mon_panier_scan')) || []; // Panier persistant
let fuelPricesDB = [];    // Cache carburants/électricité depuis get_carburants.php
let currentTotal = 0;     // Total calculé des articles sélectionnés
let especesDonneesTotal = 0; // Montant donné par le client en espèces (pour le rendu)

// ─── HISTORIQUE DES SUPPRESSIONS ──────────────────────────────────────────────
let historiqueSupprimes = []; // Articles retirés du panier courant (restaurables)

// ─── PAIEMENT MIXTE ───────────────────────────────────────────────────────────
let isSplitPayment  = false;                          // true pendant un paiement mixte
let splitParts      = { cce: 0, cb: 0, especes: 0 }; // Répartition des montants par méthode
let splitQueue      = [];    // File des étapes restantes (ex: ['CCE', 'CB', 'ESPECES'])
let splitCCEId      = null;  // cce_id reçu du dashboard après validation CCE
let splitCashAmount = null;  // Montant espèces partiel (null en mode simple)

document.addEventListener('DOMContentLoaded', () => { fetchProductsFromDB(); fetchEnergyPrices(); updateView(); });

// Écoute des signaux du Dashboard (Scan HW, TPE, et POMPE MANUELLE)
window.addEventListener('message', (event) => {
    if (event.data && event.data.action === 'HW_SCAN') processCode(event.data.code);
    
    // RECEPTION DU PLEIN DE LA BORNE MANUELLE (Borne 3)
    if (event.data && event.data.action === 'ADD_MANUAL_PUMP') {
        cart.push({
            code: 'PUMP-' + event.data.pump_id + '-' + Date.now(),
            name: 'Borne ' + event.data.pump_id + ' : ' + event.data.fuelName,
            price: parseFloat(event.data.total), 
            qty: 1, 
            selected: true,
            is_energy: true, 
            energy_type: 'fuel', 
            volume: event.data.liters, 
            unit: 'L', 
            car_id: event.data.car_id,
            pump_id: event.data.pump_id 
        });
        saveLocalCart(); updateView();
    }
    
    // RETOUR DU TPE (CB / CCE) — paiement simple OU étape TPE d'un paiement mixte
    if (event.data && event.data.action === 'PAYMENT_SUCCESS') {
        const itemsToPay = cart.filter(i => i.selected);

        if (isSplitPayment) {
            // ── Mode mixte : une étape TPE (CCE ou CB) vient de se terminer ───
            const completedStep = splitQueue.shift(); // retire l'étape qui vient d'être traitée

            // Si c'était la CCE, mémoriser le cce_id reçu du dashboard pour la transaction finale
            if (completedStep === 'CCE') {
                splitCCEId = event.data.cce_id || null;
            }

            // Lancer l'étape suivante, ou finaliser si la file est vide
            if (splitQueue.length > 0) {
                launchNextSplitStep();
            } else {
                finalizeSplitPayment(itemsToPay);
            }
            return;
        }

        // ── Mode simple (comportement original) ──────────────────────────────
        fetch('../../../../api/create_transaction.php', {
            method: 'POST', body: JSON.stringify({ mode: event.data.mode, total: currentTotal, num_caisse: 1, panier: itemsToPay, cce_id: event.data.cce_id ?? null })
        }).then(res => res.json()).then(() => {
            libererPompes(itemsToPay);
            rechargerTransactions();
            prepareReceipt(event.data.mode, 0, itemsToPay);
            document.getElementById('modal-print').classList.remove('hidden');
        }).catch(err => alert("Erreur BDD : " + err));
    }
    
    if (event.data && event.data.action === 'PAYMENT_FAILED') {
        alert("Paiement refusé : " + event.data.message);
    }
});

function fetchProductsFromDB() { fetch('../../../../api/get_produits.php').then(r => r.json()).then(j => { if (j.status === 'success') j.data.forEach(row => { productsDB[row.code] = { code: row.code, name: row.libelle, price: parseFloat(row.prix), icon: row.emoji || '📦' }; }); }); }
function fetchEnergyPrices() { fetch('../../../../api/get_carburants.php').then(r => r.json()).then(j => { if (j.status === 'success') fuelPricesDB = j.data; }); }

// Libère les pompes manuelles associées aux articles payés
function libererPompes(items) {
    items.forEach(item => {
        if (item.pump_id) {
            const iframePompes = window.parent.document.getElementById('iframe-pompes');
            if (iframePompes) iframePompes.contentWindow.postMessage({ action: 'FREE_PUMP', pump_id: item.pump_id }, '*');
        }
    });
}

// Envoie le signal de rechargement de la liste des transactions à toutes les iframes
function rechargerTransactions() {
    if (window.parent) {
        window.parent.document.querySelectorAll('iframe').forEach(ifr => {
            ifr.contentWindow.postMessage({ action: 'RELOAD_TRANSACTIONS' }, '*');
        });
    }
}
function processCode(code) { addProduct(code); }
function addProduct(code) { const product = productsDB[code]; if (!product) return; const existing = cart.find(i => i.code === code); if (existing) existing.qty++; else cart.push({ ...product, code: code, qty: 1, selected: true }); saveLocalCart(); updateView(); }
function saveLocalCart() { localStorage.setItem('mon_panier_scan', JSON.stringify(cart)); }

function updateView() {
    const list = document.getElementById('panier-list'); if(!list) return; list.innerHTML = "";
    currentTotal = 0;
    let hasEnergy = false, hasBoutique = false, nbSelected = 0;

    cart.forEach((item, index) => {
        let itemPrice = item.price !== undefined ? parseFloat(item.price) : parseFloat(item.prix || 0);
        if(item.selected) { currentTotal += itemPrice * item.qty; nbSelected++; if(item.is_energy) hasEnergy = true; else hasBoutique = true; }
        
        const row = document.createElement('div');
        row.className = `product-row ${item.selected ? '' : 'deselected'}`;
        let qtyDisplay = item.is_energy ? `${item.volume} ${item.unit}` : item.qty;
        row.innerHTML = `<span class="col-name">${item.name}</span><span class="col-price">${itemPrice.toFixed(2)}€</span><span class="col-check"><input type="checkbox" ${item.selected ? 'checked' : ''} onchange="toggleSelect(${index})"></span><span class="col-qty">${item.is_energy ? qtyDisplay : `<input type="number" value="${item.qty}" min="1" onchange="updateQty(${index}, this.value)">`}</span><span class="col-del"><button class="btn-trash" onclick="removeItem(${index})"><i class="fas fa-times"></i></button></span>`;
        list.appendChild(row);
    });

    document.getElementById('total-display').innerText = currentTotal.toFixed(2) + "€";
    updatePaymentButtons(nbSelected > 0, hasEnergy, hasBoutique);
}

function updatePaymentButtons(hasSelected, hasEnergy, hasBoutique) {
    const btnCB    = document.getElementById('btn-pay-cb');
    const btnCCE   = document.getElementById('btn-pay-cce');
    const btnCash  = document.getElementById('btn-pay-cash');
    const btnMixte = document.getElementById('btn-pay-mixte');
    if (!btnCB) return;

    if (!hasSelected) {
        btnCB.disabled = true; btnCCE.disabled = true;
        btnCash.disabled = true; if (btnMixte) btnMixte.disabled = true;
    } else {
        btnCB.disabled   = false;
        btnCash.disabled = false;
        // CCE seule : uniquement si le panier ne contient que de l'énergie
        btnCCE.disabled  = !(hasEnergy && !hasBoutique);
        if (btnMixte) btnMixte.disabled = false;
    }
}

window.initiatePayment = function(mode) {
    const itemsToPay = cart.filter(i => i.selected);
    if(itemsToPay.length === 0) return;
    
    if (mode === 'CASH') {
        document.getElementById('cash-total-display').innerText = currentTotal.toFixed(2) + " €";
        document.getElementById('input-montant-donne').value = "";
        document.getElementById('rendu-details').innerHTML = "";
        
        const btnValider = document.getElementById('btn-valider-especes');
        desactiverBoutonValider(btnValider);

        document.getElementById('modal-cash').classList.remove('hidden');
    } else {
        window.parent.postMessage({ action: 'START_PAYMENT', mode: mode, amount: currentTotal }, '*');
    }
};

/* --- LOGIQUE ESPECES ET ALGORITHME GLOUTON --- */
window.calculerRendu = function() {
    const donne = parseFloat(document.getElementById('input-montant-donne').value);
    const detailsBox = document.getElementById('rendu-details');
    const btnValider = document.getElementById('btn-valider-especes');

    if (isNaN(donne) || donne < 0) {
        detailsBox.innerHTML = "<div style='color: #c0392b; font-weight: bold;'>Erreur de saisie.</div>";
        desactiverBoutonValider(btnValider);
        return;
    }

    especesDonneesTotal = donne;
    const montantDu = splitCashAmount !== null ? splitCashAmount : currentTotal;
    let reste = parseFloat((donne - montantDu).toFixed(2));

    if(reste < 0) { 
        detailsBox.innerHTML = "<div style='color: #c0392b; font-weight: bold;'>Montant insuffisant. Il manque " + Math.abs(reste).toFixed(2) + " €</div>";
        desactiverBoutonValider(btnValider);
    } else { 
        activerBoutonValider(btnValider);
        detailsBox.innerHTML = "<div style='color: #27ae60; font-weight: bold; font-size: 1.2em; margin-bottom: 10px;'>À Rendre : " + reste.toFixed(2) + " €</div>" + algorithmeGlouton(reste);
    }
};

function desactiverBoutonValider(btn) {
    btn.disabled = true;
    btn.style.background = "#95a5a6";
    btn.style.cursor = "not-allowed";
}

function activerBoutonValider(btn) {
    btn.disabled = false;
    btn.style.background = "#27ae60";
    btn.style.cursor = "pointer";
}

function algorithmeGlouton(montant) {
    if (montant === 0) return "<div style='color: #27ae60; font-weight:bold;'>Le compte est bon, rien à rendre.</div>";
    
    const valeurs = [
        { val: 200, nom: "billet(s) de 200€" }, { val: 100, nom: "billet(s) de 100€" }, { val: 50,  nom: "billet(s) de 50€" },
        { val: 20,  nom: "billet(s) de 20€" }, { val: 10,  nom: "billet(s) de 10€" }, { val: 5,   nom: "billet(s) de 5€" },
        { val: 2,   nom: "pièce(s) de 2€" }, { val: 1,   nom: "pièce(s) de 1€" }, { val: 0.5, nom: "pièce(s) de 50c" },
        { val: 0.2, nom: "pièce(s) de 20c" }, { val: 0.1, nom: "pièce(s) de 10c" }, { val: 0.05,nom: "pièce(s) de 5c" },
        { val: 0.02,nom: "pièce(s) de 2c" }, { val: 0.01,nom: "pièce(s) de 1c" }
    ];

    let resteCentimes = Math.round(montant * 100); 
    let resultat = "<ul style='padding-left: 20px; margin: 0; font-size: 1.1em; line-height: 1.5;'>";

    for (let v of valeurs) {
        let valCentimes = Math.round(v.val * 100);
        if (resteCentimes >= valCentimes) {
            let qte = Math.floor(resteCentimes / valCentimes);
            resteCentimes = resteCentimes % valCentimes;
            resultat += `<li><strong>${qte}</strong> ${v.nom}</li>`;
        }
    }
    resultat += "</ul>";
    return resultat;
}

window.validerPaiementEspeces = function() {
    const itemsToPay = cart.filter(i => i.selected);

    if (isSplitPayment) {
        splitQueue.shift(); 
        closeModal('modal-cash');
        splitCashAmount = null;
        if (splitQueue.length > 0) {
            launchNextSplitStep();
        } else {
            finalizeSplitPayment(itemsToPay);
        }
        return;
    }

    fetch('../../../../api/create_transaction.php', {
        method: 'POST', body: JSON.stringify({ mode: 'ESPECE', total: currentTotal, num_caisse: 1, panier: itemsToPay })
    }).then(res => res.json()).then(() => {
        libererPompes(itemsToPay);
        rechargerTransactions();
        closeModal('modal-cash');
        let renduFinal = especesDonneesTotal - currentTotal;
        prepareReceipt('ESPECES', renduFinal, itemsToPay);
        document.getElementById('modal-print').classList.remove('hidden');
    }).catch(err => alert('Erreur BDD : ' + err));
};

/* --- IMPRESSION DU TICKET --- */
function prepareReceipt(mode, rendu, itemsToPay) {
    document.getElementById('r-items').innerHTML = itemsToPay.map(item => {
        let itemPrice = item.price !== undefined ? parseFloat(item.price) : parseFloat(item.prix || 0);
        return `<div style="display:flex; justify-content:space-between; font-size:12px; margin-bottom:5px;"><span>${item.name}</span><strong>${(itemPrice * item.qty).toFixed(2)} €</strong></div>`;
    }).join('');
    
    let total = itemsToPay.reduce((sum, item) => sum + ((item.price !== undefined ? parseFloat(item.price) : parseFloat(item.prix || 0)) * item.qty), 0);
    
    document.getElementById('r-total').innerText = total.toFixed(2) + " €"; 
    document.getElementById('r-mode').innerText = mode + (rendu > 0 ? " (Rendu: " + rendu.toFixed(2) + " €)" : "");
    const now = new Date(); 
    document.getElementById('r-date').innerText = now.toLocaleString();
}

window.lancerSequenceImpression = function() { 
    document.getElementById('modal-print').classList.add('hidden'); 
    const animBox = document.getElementById('receipt-anim-container');
    const paper = document.getElementById('printable-area'); 
    animBox.classList.remove('hidden'); 
    setTimeout(() => {
        paper.classList.add('anim-print'); 
        setTimeout(() => { 
            window.print(); 
            setTimeout(() => { 
                paper.classList.remove('anim-print');
                animBox.classList.add('hidden');
                finTransaction(); 
            }, 1000); 
        }, 2000); 
    }, 50);
};

window.finTransaction = function() {
    document.getElementById('modal-print').classList.add('hidden');
    
    cart = cart.filter(i => !i.selected); 
    saveLocalCart(); 
    updateView();
    
    // NOUVEAU : On réinitialise l'historique une fois la vente terminée
    historiqueSupprimes = [];
};

window.toggleSelect = function(index) { cart[index].selected = !cart[index].selected; saveLocalCart(); updateView(); };
window.updateQty = function(index, val) { if(val < 1) val = 1; cart[index].qty = parseInt(val); saveLocalCart(); updateView(); };

let itemIndexToRemove = null;

window.removeItem = function(index) { 
    itemIndexToRemove = index;
    const modal = document.getElementById('modal-confirm-del-panier');
    modal.style.display = 'flex'; 
    modal.classList.remove('hidden');
    setTimeout(() => modal.querySelector('.modal-box').style.transform = 'scale(1)', 10);
};

window.confirmRemoveItem = function() {
    closeDelPanierModal();
    if (itemIndexToRemove !== null) {
        let item = cart[itemIndexToRemove];
        if (item.pump_id) {
            const iframePompes = window.parent.document.getElementById('iframe-pompes');
            if (iframePompes) iframePompes.contentWindow.postMessage({action: 'FREE_PUMP', pump_id: item.pump_id}, '*');
        }
        
        // NOUVEAU : Sauvegarde dans l'historique
        historiqueSupprimes.push(item);

        cart.splice(itemIndexToRemove, 1); 
        saveLocalCart(); 
        updateView(); 
        itemIndexToRemove = null;
    }
};

window.cancelRemoveItem = function() {
    closeDelPanierModal();
    itemIndexToRemove = null;
};

function closeDelPanierModal() {
    const modal = document.getElementById('modal-confirm-del-panier');
    modal.querySelector('.modal-box').style.transform = 'scale(0.9)';
    setTimeout(() => {
        modal.classList.add('hidden');
        modal.style.display = 'none';
    }, 200);
}

window.closeModal = function(id) { document.getElementById(id).classList.add('hidden'); };

/* ============================================================
   PAIEMENT MIXTE
   ============================================================ */
window.openSplitModal = function() {
    if (cart.filter(i => i.selected).length === 0) return;

    isSplitPayment  = false;
    splitCCEId      = null;
    splitCashAmount = null;
    splitQueue      = [];
    splitParts      = { cce: 0, cb: 0, especes: 0 };

    const hasEnergy = cart.some(i => i.selected && i.is_energy && i.energy_type === 'fuel');
    const rowCCE    = document.getElementById('split-row-cce');
    const infoCCE   = document.getElementById('split-cce-info');
    if (rowCCE) rowCCE.style.display    = hasEnergy ? 'flex' : 'none';
    if (infoCCE) infoCCE.style.display  = hasEnergy ? 'block' : 'none';

    document.getElementById('split-total-display').innerText  = currentTotal.toFixed(2) + ' €';
    document.getElementById('split-cce').value     = '0';
    document.getElementById('split-cb').value      = '0';
    document.getElementById('split-especes').value = '0';
    document.getElementById('split-remainder').innerText       = currentTotal.toFixed(2) + ' €';
    document.getElementById('split-remainder').style.color     = '#e74c3c';
    document.getElementById('split-error').style.display       = 'none';

    const btnVal = document.getElementById('btn-valider-split');
    btnVal.disabled        = true;
    btnVal.style.background = '#95a5a6';
    btnVal.style.cursor    = 'not-allowed';

    document.getElementById('modal-split').classList.remove('hidden');
};

window.closeSplitModal = function() {
    document.getElementById('modal-split').classList.add('hidden');
};

window.updateSplitRemainder = function() {
    const cce     = Math.max(0, parseFloat(document.getElementById('split-cce').value)     || 0);
    const cb      = Math.max(0, parseFloat(document.getElementById('split-cb').value)      || 0);
    const especes = Math.max(0, parseFloat(document.getElementById('split-especes').value) || 0);
    const total   = parseFloat(currentTotal.toFixed(2));
    const reste   = parseFloat((total - cce - cb - especes).toFixed(2));

    document.getElementById('split-remainder').innerText    = reste.toFixed(2) + ' €';
    document.getElementById('split-remainder').style.color = Math.abs(reste) < 0.01 ? '#27ae60' : '#e74c3c';

    const ready  = Math.abs(reste) < 0.01 && (cce + cb + especes) > 0;
    const btnVal = document.getElementById('btn-valider-split');
    btnVal.disabled        = !ready;
    btnVal.style.background = ready ? '#8e44ad' : '#95a5a6';
    btnVal.style.cursor    = ready ? 'pointer'  : 'not-allowed';
};

window.setSplitRemainder = function(methode) {
    const cce     = Math.max(0, parseFloat(document.getElementById('split-cce').value)     || 0);
    const cb      = Math.max(0, parseFloat(document.getElementById('split-cb').value)      || 0);
    const especes = Math.max(0, parseFloat(document.getElementById('split-especes').value) || 0);
    const total   = parseFloat(currentTotal.toFixed(2));

    let autresTotal = 0;
    if (methode !== 'cce')     autresTotal += cce;
    if (methode !== 'cb')      autresTotal += cb;
    if (methode !== 'especes') autresTotal += especes;

    let resteAlloue = total - autresTotal;

    if (methode === 'cce') {
        const fuelTotal = cart.filter(i => i.selected && i.is_energy && i.energy_type === 'fuel')
                              .reduce((sum, item) => sum + ((item.price !== undefined ? parseFloat(item.price) : parseFloat(item.prix || 0)) * item.qty), 0);
        if (resteAlloue > fuelTotal) {
            resteAlloue = fuelTotal;
        }
    }

    document.getElementById('split-' + methode).value = parseFloat(Math.max(0, resteAlloue).toFixed(2));
    updateSplitRemainder();
};

window.validateSplitPayment = function() {
    const montantCCE     = parseFloat(document.getElementById('split-cce').value)     || 0;
    const montantCB      = parseFloat(document.getElementById('split-cb').value)      || 0;
    const montantEspeces = parseFloat(document.getElementById('split-especes').value) || 0;
    const errDiv         = document.getElementById('split-error');

    if (montantCCE > 0) {
        const fuelTotal = cart.filter(i => i.selected && i.is_energy && i.energy_type === 'fuel')
                              .reduce((sum, item) => sum + ((item.price !== undefined ? parseFloat(item.price) : parseFloat(item.prix || 0)) * item.qty), 0);
        
        if (montantCCE > fuelTotal) {
            errDiv.innerText = `⛔ La CCE ne peut financer que le carburant. Maximum autorisé en CCE pour ce panier : ${fuelTotal.toFixed(2)} €.`;
            errDiv.style.display = 'block';
            return;
        }
    }
    errDiv.style.display = 'none';

    splitParts = { cce: montantCCE, cb: montantCB, especes: montantEspeces };
    splitQueue = [];
    if (montantCCE     > 0) splitQueue.push('CCE');
    if (montantCB      > 0) splitQueue.push('CB');
    if (montantEspeces > 0) splitQueue.push('ESPECES');

    isSplitPayment = true;
    closeSplitModal();
    launchNextSplitStep();
};

function launchNextSplitStep() {
    if (splitQueue.length === 0) return;
    const next = splitQueue[0];

    if (next === 'CCE') {
        window.parent.postMessage({ action: 'START_PAYMENT', mode: 'CCE', amount: splitParts.cce }, '*');
    } else if (next === 'CB') {
        window.parent.postMessage({ action: 'START_PAYMENT', mode: 'CB', amount: splitParts.cb }, '*');
    } else if (next === 'ESPECES') {
        splitCashAmount = splitParts.especes;
        document.getElementById('cash-total-display').innerText = splitParts.especes.toFixed(2) + ' €';
        document.getElementById('input-montant-donne').value    = '';
        document.getElementById('rendu-details').innerHTML      = '';
        desactiverBoutonValider(document.getElementById('btn-valider-especes'));
        document.getElementById('modal-cash').classList.remove('hidden');
    }
}

function finalizeSplitPayment(itemsToPay) {
    isSplitPayment  = false;
    splitCashAmount = null;

    const total = currentTotal;
    const parties = [];
    if (splitParts.cce     > 0) parties.push(`CCE ${((splitParts.cce / total) * 100).toFixed(1)}% (${splitParts.cce.toFixed(2)}€)`);
    if (splitParts.cb      > 0) parties.push(`CB ${((splitParts.cb / total) * 100).toFixed(1)}% (${splitParts.cb.toFixed(2)}€)`);
    if (splitParts.especes > 0) parties.push(`Espèces ${((splitParts.especes / total) * 100).toFixed(1)}% (${splitParts.especes.toFixed(2)}€)`);
    const detailPaiement = parties.join(' + ');

    fetch('../../../../api/create_transaction.php', {
        method: 'POST',
        body: JSON.stringify({
            mode:             'MIXTE',
            total:            total,
            num_caisse:       1,
            panier:           itemsToPay,
            cce_id:           splitCCEId,
            detail_paiement:  detailPaiement 
        })
    }).then(res => res.json()).then(() => {
        libererPompes(itemsToPay);
        rechargerTransactions();
        prepareReceipt('Mixte : ' + detailPaiement, 0, itemsToPay);
        document.getElementById('modal-print').classList.remove('hidden');
        splitCCEId = null;
        splitParts = { cce: 0, cb: 0, especes: 0 };
    }).catch(err => alert('Erreur BDD : ' + err));
}

document.getElementById('btn-manual-code').addEventListener('click', () => { document.getElementById('modal-input').classList.remove('hidden'); document.getElementById('manual-code-input').value = ""; document.getElementById('manual-code-input').focus(); });
window.validateManual = function() { const code = document.getElementById('manual-code-input').value; if(productsDB[code]) { addProduct(code); closeModal('modal-input'); } else alert("Code introuvable."); };

document.getElementById('btn-new-basket').addEventListener('click', () => { 
    if(confirm("Vider entièrement le panier ?")) { 
        cart.forEach(item => {
            if (item.pump_id) {
                const iframePompes = window.parent.document.getElementById('iframe-pompes');
                if (iframePompes) iframePompes.contentWindow.postMessage({action: 'FREE_PUMP', pump_id: item.pump_id}, '*');
            }
        });
        cart = []; 
        historiqueSupprimes = []; // NOUVEAU : On vide aussi l'historique quand on vide manuellement le panier
        saveLocalCart(); 
        updateView(); 
    } 
});

window.openFuelModal = function() {
    const select = document.getElementById('fuel-type'); select.innerHTML = "";
    if (fuelPricesDB.length === 0) { select.innerHTML = '<option>Chargement...</option>'; fetchEnergyPrices(); }
    else { fuelPricesDB.forEach(energy => { select.appendChild(new Option(`${energy.type === 'electric' ? '⚡' : '⛽'} ${energy.nom} (${parseFloat(energy.prix).toFixed(2)} €/${energy.unit})`, `${energy.id}|${energy.nom}|${energy.type}|${energy.prix}|${energy.unit}`)); }); }
    document.getElementById('modal-fuel').classList.remove('hidden'); document.getElementById('fuel-amount').value = "";
    updateFuelParams();
};
window.updateFuelParams = function() {
    const select = document.getElementById('fuel-type');
    const infoDiv = document.getElementById('fuel-min-livrable-info');
    if (!select.value || !infoDiv) return;
    const parts = select.value.split('|');
    if (parts[2] === 'fuel') {
        const carb = fuelPricesDB.find(c => c.id == parts[0] && c.type === 'fuel');
        if (carb && carb.min_livrable !== undefined) {
            document.getElementById('fuel-min-livrable-val').innerText = carb.min_livrable + ' L';
            infoDiv.style.display = 'block';
        } else {
            infoDiv.style.display = 'none';
        }
    } else {
        infoDiv.style.display = 'none';
    }
};
window.validateFuel = function() {
    const select = document.getElementById('fuel-type'), amountInput = document.getElementById('fuel-amount');
    if (!select.value) return;
    const rawVal = select.value.split('|'), price = parseFloat(amountInput.value);
    if (isNaN(price) || price <= 0) return;

    const errDiv = document.getElementById('fuel-error-msg');

    if (rawVal[2] === 'fuel') {
        const carb = fuelPricesDB.find(c => c.id == rawVal[0] && c.type === 'fuel');
        if (carb && carb.min_livrable !== undefined && carb.min_livrable > 0) {
            const pricePerLiter = parseFloat(rawVal[3]);
            const liters = price / pricePerLiter;
            if (liters < carb.min_livrable) {
                const montantMin = (carb.min_livrable * pricePerLiter).toFixed(2);
                if (errDiv) { errDiv.innerText = `⛔ Minimum ${carb.min_livrable} L requis (soit ${montantMin} € min.)`; errDiv.style.display = 'block'; }
                return;
            }
        }
    }

    if (errDiv) errDiv.style.display = 'none';
    cart.push({ code: (rawVal[2] === 'fuel' ? 'FUEL-' : 'ELEC-') + Date.now(), name: rawVal[1], price: price, qty: 1, selected: true, is_energy: true, energy_type: rawVal[2], volume: (price / parseFloat(rawVal[3])).toFixed(2), unit: rawVal[4], car_id: parseInt(rawVal[0]) });
    saveLocalCart(); updateView(); closeModal('modal-fuel');
};

/* ==========================================
   NOUVEAU : FONCTIONS POUR L'HISTORIQUE
========================================== */
window.ouvrirHistorique = function() {
    const liste = document.getElementById('liste-historique');
    liste.innerHTML = ''; 

    if (historiqueSupprimes.length === 0) {
        liste.innerHTML = '<div class="historique-vide">Aucun article n\'a été retiré du panier en cours.</div>';
    } else {
        // On fait une boucle inversée avec un for classique pour garder le vrai index du tableau (nécessaire pour la restauration)
        for (let i = historiqueSupprimes.length - 1; i >= 0; i--) {
            let item = historiqueSupprimes[i];
            let prix = item.price !== undefined ? parseFloat(item.price) : parseFloat(item.prix || 0);
            
            liste.innerHTML += `
                <div class="historique-item" style="display: flex; align-items: center; justify-content: space-between; padding: 10px 0; border-bottom: 1px dashed #ccc;">
                    <div style="flex: 1;">
                        <span style="color: #7f8c8d;"><i class="fas fa-times-circle" style="color:#e74c3c; margin-right:5px;"></i> ${item.name} (x${item.qty})</span><br>
                        <strong style="color: #2c3e50;">${(prix * item.qty).toFixed(2)} €</strong>
                    </div>
                    <button onclick="restaurerItem(${i})" title="Restaurer dans le panier" style="background: #27ae60; color: white; border: none; border-radius: 4px; padding: 6px 12px; cursor: pointer; font-size: 0.9em; margin-left: 10px; font-weight: bold; transition: 0.2s;">
                        <i class="fas fa-undo"></i>
                    </button>
                </div>
            `;
        }
    }
    document.getElementById('modal-historique').classList.remove('hidden');
};

window.fermerHistorique = function() {
    document.getElementById('modal-historique').classList.add('hidden');
};

// Fonction pour remettre un article supprimé dans le panier
window.restaurerItem = function(index) {
    let item = historiqueSupprimes[index];
    if (!item) return;

    // 1. Retirer de l'historique
    historiqueSupprimes.splice(index, 1);

    // 2. Vérifier si l'article est déjà dans le panier (sauf pour les énergies/pompes qui sont uniques)
    const existing = cart.find(i => i.code === item.code && !item.is_energy);
    
    if (existing) {
        existing.qty += item.qty; // Ajoute la quantité si le produit y est déjà
    } else {
        item.selected = true; // S'assurer qu'il est coché par défaut
        cart.push(item); // L'ajoute comme nouvelle ligne
    }

    // 3. Sauvegarder et mettre à jour l'affichage
    saveLocalCart();
    updateView();

    // 4. Rafraîchir la modale d'historique (ou la fermer si elle est vide)
    if (historiqueSupprimes.length === 0) {
        fermerHistorique();
    } else {
        ouvrirHistorique();
    }
};