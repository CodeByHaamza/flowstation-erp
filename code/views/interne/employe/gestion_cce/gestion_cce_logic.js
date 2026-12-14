/**
 * code/views/interne/employe/gestion_cce/gestion_cce_logic.js
 * Module de gestion des Cartes Client Embarquées (CCE)
 *
 * Ce module permet à l'employé de gérer le cycle de vie complet des cartes CCE :
 *
 * Onglet CRÉATION :
 * 1. Saisie des informations client (nom, prénom, email, téléphone)
 * 2. Encaissement de 10€ sur le TPE (frais de carte)
 * 3. Scan de la nouvelle carte vierge → appel create_cce
 *
 * Onglet RÉÉDITION (carte perdue/endommagée) :
 * 1. Recherche du client par identité → appel search_cce
 * 2. Encaissement de 10€ sur le TPE (frais de remplacement)
 * 3. Scan de la carte de remplacement → appel reissue_cce
 * (le crédit est transféré de l'ancienne à la nouvelle carte)
 *
 * Onglet CONSULTATION :
 * - Affichage du solde, dernier rechargement et historique des transactions
 * par saisie de l'ID de carte → appel get_cce_info
 *
 * Communications postMessage :
 * Envoie  → START_PAYMENT (initiator: 'cce') : demande 10€ au TPE pour création/réédition
 * Reçoit  ← CCE_PAYMENT_SUCCESS : paiement validé → passe à l'étape scan de carte
 * Reçoit  ← CCE_PAYMENT_FAILED  : paiement échoué → affiche erreur
 */

// ─── ÉTAT DU MODULE ───────────────────────────────────────────────────────────
let infosClientTemp = {}; 
let currentMode = "creation"; 
let pendingAction = null; 

// --- NAVIGATION ONGLET ---
window.switchTab = function(tabName) {
    currentMode = tabName;

    ['form-creation', 'form-reedition', 'form-consultation'].forEach(id => {
        document.getElementById(id).classList.add('hidden');
        document.getElementById(id).classList.remove('active');
    });
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));

    const tabIndex = { creation: 0, reedition: 1, consultation: 2 };
    document.getElementById('form-' + tabName).classList.remove('hidden');
    document.getElementById('form-' + tabName).classList.add('active');
    document.querySelectorAll('.tab-btn')[tabIndex[tabName]].classList.add('active');
};

// --- VALIDATION DES CHAMPS ---
window.verifierChamps = function(prefixe) {
    const nom = document.getElementById(prefixe + '-nom').value.trim();
    const prenom = document.getElementById(prefixe + '-prenom').value.trim();
    const email = document.getElementById(prefixe + '-email').value.trim();
    const tel = document.getElementById(prefixe + '-tel').value.trim();

    if (!nom || !prenom || !email || !tel) {
        afficherModal("Veuillez remplir<br>tous les champs.");
        return null;
    }

    const regexEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const regexTel = /^[0-9]{10}$/;

    if (!regexEmail.test(email)) { afficherModal(`Le champ "E-mail"<br>est invalide`); return null; }
    if (!regexTel.test(tel)) { afficherModal(`Le champ "Numéro"<br>est invalide`); return null; }

    return { nom, prenom, email, tel };
};

// --- LOGIQUE CRÉATION (MODIFIÉE : SANS PAIEMENT) ---
window.validerCreation = function() {
    const infos = verifierChamps('c');
    if (infos) {
        infosClientTemp = infos;
        // Plus d'attente TPE : on passe directement à la demande de scan de la carte
        afficherModal("Informations validées !<br>Veuillez scanner la NOUVELLE carte vierge.", "Scanner", simulerScanCreation);
    }
};

window.simulerScanCreation = function() {
    closeModal();
    let newId = prompt("Simulation Scan : Entrez l'ID de la NOUVELLE carte vierge (ex: 2) :");
    if (!newId) return;

    // Utilisation de FormData pour garantir que le PHP lise correctement $_POST
    let formData = new FormData();
    formData.append('action', 'create_cce');
    formData.append('cce_id', newId);
    formData.append('nom', infosClientTemp.nom);
    formData.append('prenom', infosClientTemp.prenom);
    formData.append('email', infosClientTemp.email);
    formData.append('tel', infosClientTemp.tel);

    fetch('../../../../api/cce.php', {
        method: 'POST',
        // Avec FormData, on ne met PAS de Content-Type, le navigateur s'en charge
        body: formData
    })
    .then(res => res.json())
    .then(data => {
        if (data.status === 'success') {
            afficherModal("La carte a été<br>créée avec succès ✅");
            viderFormulaires();
        } else {
            afficherModal("Erreur Base de Données :<br>" + (data.message || "L'ID est peut-être déjà utilisé."));
        }
    })
    .catch(err => afficherModal("Erreur de communication API."));
};

// --- LOGIQUE RÉÉDITION (INCHANGÉE : AVEC PAIEMENT 10€) ---
window.validerRecherche = function() {
    const infos = verifierChamps('r');
    if (infos) {
        infosClientTemp = infos;
        
        let formData = new FormData();
        formData.append('action', 'search_cce');
        formData.append('nom', infos.nom);
        formData.append('prenom', infos.prenom);
        formData.append('email', infos.email);
        formData.append('tel', infos.tel);

        fetch('../../../../api/cce.php', {
            method: 'POST',
            body: formData
        })
        .then(res => res.json())
        .then(data => {
            if (data.status === 'success') {
                infosClientTemp.old_id = data.cce_id;
                pendingAction = 'reedition'; 
                
                afficherModal("Client trouvé.<br>Veuillez faire régler 10€<br>sur le TPE au client.", "En attente...");
                document.getElementById('modal-btn-action').disabled = true;
                
                window.parent.postMessage({ action: 'START_PAYMENT', mode: 'CB', amount: 10.00, initiator: 'cce' }, '*');
            } else {
                afficherModal("Aucun client ne<br>correspond<br>aux champs remplis.");
            }
        })
        .catch(err => afficherModal("Erreur de communication API."));
    }
};

window.simulerScanReedition = function() {
    closeModal();
    let newId = prompt("Simulation Scan : Entrez l'ID de la NOUVELLE carte de remplacement :");
    if (!newId) return;

    let formData = new FormData();
    formData.append('action', 'reissue_cce');
    formData.append('old_id', infosClientTemp.old_id);
    formData.append('new_id', newId);

    fetch('../../../../api/cce.php', {
        method: 'POST',
        body: formData
    })
    .then(res => res.json())
    .then(data => {
        if (data.status === 'success') {
            afficherModal("La carte a été<br>rééditée avec succès ✅.");
            viderFormulaires();
        } else {
            afficherModal("Erreur Base de Données :<br>" + (data.message || "Erreur inconnue."));
        }
    })
    .catch(err => afficherModal("Erreur de communication API."));
};

// --- ECOUTEUR DES PAIEMENTS TPE (MODIFIÉ) ---
window.addEventListener('message', (event) => {
    if (event.data.action === 'CCE_PAYMENT_SUCCESS' && pendingAction === 'reedition') {
        
        // On enregistre uniquement la réédition dans l'historique
        fetch('../../../../api/create_transaction.php', {
            method: 'POST',
            body: JSON.stringify({ 
                mode: 'CB', 
                total: 10.00, 
                num_caisse: 1, 
                panier: [{ name: 'Réédition Carte CCE', qty: 1, price: 10.00 }] 
            })
        }).then(() => {
            const transIframe = window.parent.document.getElementById('iframe-transactions');
            if(transIframe) transIframe.contentWindow.postMessage({ action: 'RELOAD_TRANSACTIONS' }, '*');
        });

        afficherModal("Paiement validé ! ✅<br>Veuillez scanner la carte de REMPLACEMENT.", "Scanner", simulerScanReedition);
        pendingAction = null; 
    } 
    else if (event.data.action === 'CCE_PAYMENT_FAILED' && pendingAction) {
        afficherModal("Le paiement a échoué<br>ou a été annulé.");
        pendingAction = null;
    }
});

// --- GESTION DES MODALS ---
window.afficherModal = function(messageHTML, txtBouton = "OK", actionBtn = closeModal) {
    document.getElementById('modal-content').innerHTML = messageHTML;
    let btn = document.getElementById('modal-btn-action');
    btn.innerText = txtBouton;
    btn.disabled = false;
    btn.onclick = actionBtn;
    document.getElementById('modal-overlay').classList.remove('hidden');
};

window.closeModal = function() { document.getElementById('modal-overlay').classList.add('hidden'); };
window.viderFormulaires = function() { document.querySelectorAll('input').forEach(input => input.value = ''); };

// --- CONSULTATION CCE ---
window.validerConsultation = function() {
    const cceId = document.getElementById('cons-id').value.trim();
    const resultDiv = document.getElementById('cons-result');
    const errorDiv = document.getElementById('cons-error');
    resultDiv.style.display = 'none';
    errorDiv.style.display = 'none';

    if (!cceId) { errorDiv.innerText = 'Veuillez saisir un ID de carte.'; errorDiv.style.display = 'block'; return; }

    fetch(`../../../../api/cce.php?action=get_cce_info&cce_id=${encodeURIComponent(cceId)}`)
        .then(res => res.json())
        .then(data => {
            if (data.status !== 'success') {
                errorDiv.innerText = data.message || 'Carte introuvable.';
                errorDiv.style.display = 'block';
                return;
            }

            document.getElementById('cons-nom').innerText = `${data.prenom} ${data.nom} — Carte #${cceId}`;
            document.getElementById('cons-solde').innerText = parseFloat(data.solde).toFixed(2) + ' €';

            if (data.dernier_apport) {
                document.getElementById('cons-last-apport').innerText = `${parseFloat(data.dernier_apport.montant).toFixed(2)} € le ${data.dernier_apport.date}`;
            } else {
                document.getElementById('cons-last-apport').innerText = 'Aucun rechargement';
            }

            const txDiv = document.getElementById('cons-transactions');
            if (data.transactions.length === 0) {
                txDiv.innerHTML = '<div style="padding:10px; color:#7f8c8d; text-align:center;">Aucune transaction</div>';
            } else {
                let headerHTML = `
                    <div class="tx-row tx-header">
                        <span>Date</span>
                        <span>Heure</span>
                        <span style="text-align: center;">Mode</span>
                        <span style="text-align: right;">Total</span>
                    </div>`;

                let rowsHTML = data.transactions.map(tx =>
                    `<div class="tx-row">
                        <span class="tx-date">${tx.date}</span>
                        <span class="tx-heure">${tx.heure}</span>
                        <span class="tx-type">${tx.type_paiement}</span>
                        <span class="tx-montant">${parseFloat(tx.prix).toFixed(2)} €</span>
                    </div>`
                ).join('');

                txDiv.innerHTML = headerHTML + rowsHTML;
            }

            resultDiv.style.display = 'block';
        })
        .catch(() => { errorDiv.innerText = 'Erreur de communication API.'; errorDiv.style.display = 'block'; });
};