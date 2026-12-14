/**
 * code/views/interne/gerant/transactions/transactions_logic.js
 * Module gérant — Relevés journaliers et validation des transactions
 *
 * Ce module (différent du module transactions de l'employé) permet au gérant de :
 *   - Visualiser les transactions groupées par journée
 *   - Voir le détail de chaque journée (transactions du buffer JSON + BDD)
 *   - Valider une journée : transfert du buffer JSON vers la base de données
 *     via valider_donnees.php (type: "releve_jour")
 *
 * Source des données (double source) :
 *   - get_transactions.php : transactions validées en base de données
 *   - gerant_releves.php   : fusion buffer JSON + BDD pour les relevés complets
 *
 * Communication postMessage :
 *   Reçoit ← RELOAD_TRANSACTIONS : rafraîchit la liste après une nouvelle vente
 *
 * Processus de validation :
 *   1. Gérant sélectionne une date avec des transactions en attente (buffer JSON)
 *   2. Clique "Valider le relevé"
 *   3. Appel POST à valider_donnees.php → INSERT en BDD + vidage du buffer
 *   4. Rafraîchissement automatique de la vue
 *
 * État du module :
 *   relevesData    — Liste des relevés journaliers (agrégés par date)
 *   dateToValidate — Date sélectionnée pour la validation en attente
 */

// ─── ÉTAT DU MODULE ───────────────────────────────────────────────────────────
let relevesData    = []; // Cache des relevés groupés par date
let dateToValidate = null; // Date en attente de validation

document.addEventListener('DOMContentLoaded', loadReleves);

// Écoute le signal de rechargement envoyé par d'autres modules (ex: après une vente)
window.addEventListener('message', (event) => {
    if (event.data && event.data.action === 'RELOAD_TRANSACTIONS') {
        loadReleves(); 
    }
});

function loadReleves() {
    fetch('../../../../api/gerant_releves.php')
    .then(res => res.json())
    .then(data => {
        const list = document.getElementById('releves-list');
        if (!list) return; // SÉCURITÉ : Empêche l'erreur si exécuté dans la mauvaise fenêtre
        list.innerHTML = "";
        
        if (data.status === 'success') {
            relevesData = data.data; 
            
            if (relevesData.length === 0) {
                list.innerHTML = `<div class="empty-msg"><i class="fas fa-info-circle"></i> Aucun relevé de transaction disponible.</div>`;
                return;
            }
            
            relevesData.forEach((rel, index) => {
                const card = document.createElement('div');
                card.className = `releve-card ${rel.status}`;
                card.onclick = () => showDetails(index);
                
                let statusHtml = rel.status === 'pending' 
                    ? `<span class="badge pending"><i class="fas fa-hourglass-half"></i> Non validé</span>`
                    : `<span class="badge validated"><i class="fas fa-check-circle"></i> Validé (BDD)</span>`;
                
                let btnHtml = rel.status === 'pending'
                    ? `<button class="btn-valider" onclick="demanderValidation('${rel.date}', event)"><i class="fas fa-save"></i> Archiver la journée</button>`
                    : ``;
                    
                let energiesHtml = '';
                for (const [name, infos] of Object.entries(rel.energies)) {
                    let unit = name.toLowerCase().includes('charge') ? 'kWh' : 'L';
                    energiesHtml += `
                        <div class="energy-row">
                            <span class="e-name">${name}</span>
                            <span class="e-vol">${infos.volume.toFixed(2)} ${unit}</span>
                            <span class="e-prix">${infos.montant.toFixed(2)} €</span>
                        </div>
                    `;
                }
                
                if (energiesHtml === '') energiesHtml = '<div class="energy-row" style="justify-content:center; color:#7f8c8d; font-style:italic;">Aucune énergie délivrée</div>';

                card.innerHTML = `
                    <div class="card-header">
                        <h3>Relevé du ${formatDate(rel.date)}</h3>
                        ${statusHtml}
                    </div>
                    <div class="card-body">
                        <div class="summary-box">
                            <div class="sum-item">
                                <i class="fas fa-receipt" style="color:#3498db; font-size:1.5em;"></i>
                                <div>
                                    <p class="sum-title">Total Transactions</p>
                                    <p class="sum-val">${rel.nb_tx}</p>
                                </div>
                            </div>
                            <div class="sum-item">
                                <i class="fas fa-coins" style="color:#f1c40f; font-size:1.5em;"></i>
                                <div>
                                    <p class="sum-title">Chiffre d'Affaires</p>
                                    <p class="sum-val total-eur">${parseFloat(rel.total_eur).toFixed(2)} €</p>
                                </div>
                            </div>
                        </div>
                        <div class="energies-box">
                            <h4><i class="fas fa-gas-pump"></i> Détail des énergies</h4>
                            <div class="energies-list">
                                ${energiesHtml}
                            </div>
                        </div>
                    </div>
                    ${btnHtml ? `<div class="card-footer">${btnHtml}</div>` : ''}
                `;
                list.appendChild(card);
            });
        } else {
            if (!list) return;
            list.innerHTML = `<div class="empty-msg" style="color:#e74c3c; border: 2px solid #e74c3c; padding: 20px; border-radius: 8px;">
                <i class="fas fa-exclamation-triangle" style="font-size:2em; margin-bottom:10px; display:block;"></i> 
                <strong>Impossible d'afficher les relevés :</strong><br>${data.message}
            </div>`;
        }
    })
    .catch(err => {
        const list = document.getElementById('releves-list');
        if (!list) return;
        list.innerHTML = `<div class="empty-msg" style="color:#e74c3c; border: 2px solid #e74c3c; padding: 20px; border-radius: 8px;">
            <i class="fas fa-bomb" style="font-size:2em; margin-bottom:10px; display:block;"></i> 
            <strong>Erreur de réseau :</strong> Impossible de lire le fichier des transactions.
        </div>`;
    });
}

function showDetails(index) {
    const rel = relevesData[index];
    document.getElementById('details-title').innerHTML = `<i class="fas fa-list-ul"></i> Détails du ${formatDate(rel.date)} <span style="font-size:0.7em; color:#7f8c8d;">(${rel.transactions.length} transactions)</span>`;
    
    const list = document.getElementById('details-list');
    list.innerHTML = "";
    
    if (rel.transactions.length === 0) {
        list.innerHTML = `<div style="text-align:center; padding:20px; color:#7f8c8d; font-style:italic;">Aucune transaction enregistrée.</div>`;
    } else {
        rel.transactions.forEach(t => {
            const div = document.createElement('div');
            div.className = 'trans-item';
            
            let colorPaiement = "#7f8c8d";
            if(t.type_paiement === 'CB') colorPaiement = "#3498db";
            if(t.type_paiement === 'CCE') colorPaiement = "#f39c12";
            if(t.type_paiement === 'ESPECE') colorPaiement = "#27ae60";

            div.innerHTML = `
                <div class="trans-top">
                    <span class="trans-time"><i class="far fa-clock"></i> ${t.heure}</span>
                    <span class="trans-type" style="background:${colorPaiement};">${t.type_paiement}</span>
                    <span class="trans-price">${parseFloat(t.prix).toFixed(2)} €</span>
                </div>
                <div class="trans-details">${t.details || 'Aucun détail'}</div>
            `;
            list.appendChild(div);
        });
    }
    
    document.getElementById('modal-details').classList.remove('hidden');
}

function closeDetails() {
    document.getElementById('modal-details').classList.add('hidden');
}

function demanderValidation(date, event) {
    event.stopPropagation();
    dateToValidate = date;
    document.getElementById('confirm-msg').innerHTML = `Voulez-vous vraiment valider et archiver dans la BDD toutes les transactions du <strong>${formatDate(date)}</strong> ?`;
    document.getElementById('modal-confirm').classList.remove('hidden');
}

function closeConfirm() {
    document.getElementById('modal-confirm').classList.add('hidden');
    dateToValidate = null;
}

function executerValidation() {
    if (!dateToValidate) return;
    document.getElementById('modal-confirm').classList.add('hidden');
    
    fetch('../../../../api/valider_donnees.php', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ type: 'releve_jour', date: dateToValidate })
    })
    .then(res => res.json())
    .then(data => {
        const modalRes = document.getElementById('modal-result');
        document.getElementById('result-title').textContent = data.status === 'success' ? "Succès" : "Erreur";
        document.getElementById('result-title').style.color = data.status === 'success' ? "#28a745" : "#dc3545";
        document.getElementById('result-message').textContent = data.message;
        modalRes.classList.remove('hidden');
        
        if(data.status === 'success') {
            loadReleves();
            if (window.parent) {
                window.parent.document.querySelectorAll('iframe').forEach(ifr => {
                    ifr.contentWindow.postMessage({ action: 'RELOAD_TRANSACTIONS' }, '*');
                });
            }
        }
    });
}

function closeResult() {
    document.getElementById('modal-result').classList.add('hidden');
}

function formatDate(dateStr) {
    if (!dateStr) return "";
    const [y, m, d] = dateStr.split('-');
    return `${d}/${m}/${y}`;
}