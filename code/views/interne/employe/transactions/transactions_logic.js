// code/views/interne/employe/transactions/transactions_logic.js

let txIdToValidate = null;

function formaterOrigineTransaction(numCaisse, numPompe) {
    if (numCaisse && numPompe) return `Caisse n°${numCaisse} / Borne n°${numPompe}`;
    if (numCaisse) return `Caisse n°${numCaisse}`;
    if (numPompe) return `Borne n°${numPompe}`;
    return 'Non défini';
}

document.addEventListener('DOMContentLoaded', () => {
    loadTransactions(); 
});

window.addEventListener('message', (event) => {
    if (event.data && event.data.action === 'RELOAD_TRANSACTIONS') {
        loadTransactions(); 
    }
});

function loadTransactions(queryParams = "") {
    fetch(`../../../../api/get_transactions.php${queryParams}`)
        .then(res => res.json())
        .then(data => {
            const list = document.getElementById('trans-list');
            if (!list) return; // Sécurité au cas où
            list.innerHTML = "";

            if (data.status === 'success') {
                if (data.data.length === 0) {
                    list.innerHTML = `<div style="text-align:center; padding:20px; color:#7f8c8d; font-style:italic;">Aucune transaction trouvée.</div>`;
                    return;
                }

                data.data.forEach(t => {
                    const div = document.createElement('div');
                    div.className = 'trans-item';
                    
                    let colorPaiement = "#7f8c8d";
                    if(t.type_paiement === 'CB') colorPaiement = "#3498db";
                    if(t.type_paiement === 'CCE') colorPaiement = "#f39c12";
                    if(t.type_paiement === 'ESPECE') colorPaiement = "#27ae60";

                    let btnAction = "";
                    if (t.status === 'validated') {
                        btnAction = `<button class="btn-valider-bdd" disabled style="background:#6c757d;"><i class="fas fa-check"></i> Validé (BDD)</button>`;
                    } else {
                        btnAction = `<span style="font-size:12px; color:#e67e22; font-style:italic; font-weight:bold;"><i class="fas fa-hourglass-half"></i> En attente de relevé</span>`;
                    }

                    div.innerHTML = `
                        <div class="trans-top">
                            <span class="trans-time"><i class="far fa-clock"></i> ${t.heure} - ${formaterOrigineTransaction(t.num_caisse, t.num_pompe)}</span>
                            <span class="trans-type" style="background:${colorPaiement};">${t.type_paiement}</span>
                            <span class="trans-price">${parseFloat(t.prix).toFixed(2)} €</span>
                        </div>
                        <div class="trans-details">${t.details || 'Aucun détail'}</div>
                        <div class="action-zone">${btnAction}</div>
                    `;
                    list.appendChild(div);
                });
            }
        })
        .catch(err => console.error("Erreur chargement transactions employé", err));
}

window.openFilters = function() { document.getElementById('modal-filters').classList.remove('hidden'); };
window.closeFilters = function() { document.getElementById('modal-filters').classList.add('hidden'); };
window.applyFilters = function() {
    const hMin = document.getElementById('f-heure-min').value, hMax = document.getElementById('f-heure-max').value;
    const mMin = document.getElementById('f-montant-min').value, mMax = document.getElementById('f-montant-max').value;
    const type = document.getElementById('f-type').value;
    
    const elCaisse = document.getElementById('f-caisse');
    const elPompe = document.getElementById('f-pompe');
    const caisse = elCaisse ? elCaisse.value : '';
    const pompe = elPompe ? elPompe.value : '';

    let params = [];
    if (hMin) params.push(`heure_min=${hMin}`); if (hMax) params.push(`heure_max=${hMax}`);
    if (mMin) params.push(`montant_min=${mMin}`); if (mMax) params.push(`montant_max=${mMax}`);
    if (type) params.push(`type_paiement=${type}`);
    if (caisse) params.push(`num_caisse=${caisse}`); 
    if (pompe) params.push(`num_pompe=${pompe}`);    

    closeFilters(); loadTransactions(params.length > 0 ? "?" + params.join("&") : "");
};