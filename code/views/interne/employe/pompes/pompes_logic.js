// code/views/employe/pompes_logic.js

// DÉCLARATION DES 14 BORNES
const defaultPompes = [
    { id: 1, label: 'Borne n°1', type: 'fuel', subtype: 'Carburant (Borne)', active: true, attentePaiement: false, envoyeEnCaisse: false },
    { id: 2, label: 'Borne n°2', type: 'fuel', subtype: 'Carburant (Borne)', active: true, attentePaiement: false, envoyeEnCaisse: false },
    { id: 3, label: 'Borne n°3', type: 'fuel', subtype: 'Carburant (Caisse)', active: true, attentePaiement: false, envoyeEnCaisse: false },
    { id: 4, label: 'Borne n°4', type: 'fuel', subtype: 'Carburant (Caisse)', active: true, attentePaiement: false, envoyeEnCaisse: false },
    { id: 5, label: 'Borne n°5', type: 'electric', subtype: 'Chargeur Rapide', active: true, attentePaiement: false, envoyeEnCaisse: false },
    { id: 6, label: 'Borne n°6', type: 'electric', subtype: 'Chargeur Rapide', active: true, attentePaiement: false, envoyeEnCaisse: false },
    { id: 7, label: 'Borne n°7', type: 'electric', subtype: 'Chargeur Rapide', active: true, attentePaiement: false, envoyeEnCaisse: false },
    { id: 8, label: 'Borne n°8', type: 'electric', subtype: 'Chargeur Rapide', active: true, attentePaiement: false, envoyeEnCaisse: false },
    { id: 9, label: 'Borne n°9', type: 'electric', subtype: 'Chargeur Rapide', active: true, attentePaiement: false, envoyeEnCaisse: false },
    { id: 10, label: 'Borne n°10', type: 'electric', subtype: 'Chargeur Rapide', active: true, attentePaiement: false, envoyeEnCaisse: false },
    { id: 11, label: 'Borne n°11', type: 'electric', subtype: 'Chargeur Rapide', active: true, attentePaiement: false, envoyeEnCaisse: false },
    { id: 12, label: 'Borne n°12', type: 'electric', subtype: 'Chargeur Rapide', active: true, attentePaiement: false, envoyeEnCaisse: false },
    { id: 13, label: 'Borne n°13', type: 'electric', subtype: 'Chargeur Lent', active: true, attentePaiement: false, envoyeEnCaisse: false },
    { id: 14, label: 'Borne n°14', type: 'electric', subtype: 'Chargeur Lent', active: true, attentePaiement: false, envoyeEnCaisse: false }
];

// Changement de version pour forcer le navigateur à recréer les bornes
const VERSION_CACHE = "v8"; 
if (localStorage.getItem('version_pompes') !== VERSION_CACHE) {
    localStorage.removeItem('etat_pompes'); localStorage.setItem('version_pompes', VERSION_CACHE);
}

let pompes = JSON.parse(localStorage.getItem('etat_pompes')) || defaultPompes;
pompes.forEach(p => { p.utilisee = false; p.simData = null; p.simTimer = null; p.envoyeEnCaisse = p.envoyeEnCaisse || false; });
let selectedId = 1;
let dbCarburants = []; 

document.addEventListener('DOMContentLoaded', () => {
    fetchGaugesData(); renderPumpList(); updateDetailView();
    fetch('../../../../api/get_carburants.php').then(res => res.json()).then(data => {
        if (data.status === 'success') { dbCarburants = data.data.filter(c => c.type === 'fuel'); }
    });
});

window.addEventListener('message', (event) => {
    if (event.data && event.data.action === 'FREE_PUMP') {
        const p = pompes.find(x => x.id === event.data.pump_id);
        if (p) {
            p.utilisee = false; p.attentePaiement = false; p.simData = null; p.envoyeEnCaisse = false;
            saveState(); fetchGaugesData();
        }
    }
});

function fetchGaugesData() {
    fetch('../../../../api/get_pompes.php').then(res => res.json()).then(data => { if (data.status === 'success') renderGauges(data.data); });
}

function renderGauges(stocks) {
    const container = document.getElementById('gauges-container'); container.innerHTML = "";
    stocks.forEach(s => {
        let max = parseFloat(s.stock_max), cur = parseFloat(s.stock), pct = (max > 0) ? Math.round((cur / max) * 100) : 0;
        let color = pct < 20 ? '#e74c3c' : (pct < 50 ? '#f39c12' : '#2ecc71');
        container.innerHTML += `<div class="gauge-item"><div class="gauge-title">${s.nom}</div><div class="gauge-bar-bg"><div class="gauge-fill" style="width: ${pct}%; background-color: ${color};"></div><div class="gauge-text">${pct}%</div></div></div>`;
    });
}

function saveState() {
    const toSave = pompes.map(p => ({ id: p.id, label: p.label, type: p.type, subtype: p.subtype, active: p.active, attentePaiement: p.attentePaiement, envoyeEnCaisse: p.envoyeEnCaisse }));
    localStorage.setItem('etat_pompes', JSON.stringify(toSave));
    renderPumpList(); updateDetailView();
}

function renderPumpList() {
    const container = document.getElementById('pump-list-container'); container.innerHTML = "";
    pompes.forEach(p => {
        const div = document.createElement('div');
        div.className = `pump-card ${p.id === selectedId ? 'selected' : ''}`;
        div.onclick = () => { selectedId = p.id; renderPumpList(); updateDetailView(); };

        const statusIcon = p.active ? '<i class="fas fa-power-off status-on"></i>' : '<i class="fas fa-times status-off"></i>';
        
        let tagHtml = 'Libre';
        if (p.attentePaiement && p.envoyeEnCaisse) tagHtml = '<span style="color:#e67e22; font-weight:bold;"><i class="fas fa-cash-register"></i> En Caisse</span>';
        else if (p.attentePaiement) tagHtml = '<span style="color:#f39c12; font-weight:bold;"><i class="fas fa-hourglass-half"></i> En attente</span>';
        else if (p.utilisee && p.simData && p.simData.progress >= 1) tagHtml = '<span style="color:#27ae60; font-weight:bold;"><i class="fas fa-check"></i> Terminé</span>';
        else if (p.utilisee) tagHtml = '<span style="background:rgba(255,255,255,0.8); padding:2px 5px; border-radius:5px; color:#f39c12; font-weight:bold;"><i class="fas fa-spinner fa-spin"></i> En cours</span>';

        div.innerHTML = `<div class="corner-status">${statusIcon}</div><div class="pump-title">${p.label}</div><div class="pump-subtitle">${p.subtype}</div><div style="font-size: 0.85em; margin-top: 5px;">${tagHtml}</div>`;
        container.appendChild(div);
    });
}

function updateDetailView() {
    const p = pompes.find(x => x.id === selectedId); if (!p) return;
    document.getElementById('detail-titre').innerText = `${p.label} (${p.subtype})`;
    const btnToggle = document.getElementById('btn-toggle-etat');
    
    // --- CORRECTION ALIGNEMENT DES BOUTONS (FIX DEMANDÉ) ---
    const actionsContainer = btnToggle.parentNode;
    // Styles inline sur le parent pour forcer l'alignement vertical gauche (comme le rougesemble l'être)
    actionsContainer.style.display = 'flex';
    actionsContainer.style.flexDirection = 'column';
    actionsContainer.style.alignItems = 'flex-start'; // Aligne à gauche (comme le rouge)
    actionsContainer.style.gap = '10px'; // Gère l'espace entre les boutons
    
    // On s'assure que le bouton rouge a aussi une largeur auto
    btnToggle.style.width = 'auto'; 

    if (p.active) { btnToggle.innerText = "Désactiver la borne"; btnToggle.className = "btn-action-unique btn-desactiver"; } 
    else { btnToggle.innerText = "Activer la borne"; btnToggle.className = "btn-action-unique btn-activer"; }

    let btnEnvoyer = document.getElementById('btn-envoyer-caisse');
    if (!btnEnvoyer) {
        btnEnvoyer = document.createElement('button');
        btnEnvoyer.id = 'btn-envoyer-caisse';
        btnEnvoyer.className = 'btn-action-unique';
        // btnEnvoyer.style.marginTop = '10px'; // Retiré car géré par le 'gap' du parent
        btnEnvoyer.style.backgroundColor = '#3498db'; 
        btnEnvoyer.style.width = 'auto'; // Force largeur automatique pour ne pas prendre 100% (FIX DEMANDÉ)
        btnEnvoyer.innerHTML = '<i class="fas fa-share-square"></i> Envoyer en caisse';
        // On l'insère juste après le bouton Toggle
        btnToggle.parentNode.insertBefore(btnEnvoyer, btnToggle.nextSibling);
    }
    
    if (p.attentePaiement && !p.envoyeEnCaisse) {
        btnEnvoyer.style.display = 'block';
        btnEnvoyer.onclick = () => envoyerEnCaisse(p.id);
    } else {
        btnEnvoyer.style.display = 'none';
    }

    const boxElec = document.getElementById('box-elec'), boxCarb = document.getElementById('box-carb');
    if (p.type === 'electric') {
        boxElec.classList.remove('disabled-box'); boxCarb.classList.add('disabled-box');
        if (p.utilisee && p.simData) {
            document.getElementById('e-prix').innerText = p.simData.priceKwh.toFixed(2) + ' €/kWh';
            document.getElementById('e-temps').innerText = Math.ceil(p.simData.timeTotal - p.simData.timeElapsed) + ' sec';
            document.getElementById('e-qtedem').innerText = p.simData.targetKwh + ' kWh';
            document.getElementById('e-qterest').innerText = (p.simData.targetKwh * (1 - p.simData.progress)).toFixed(1) + ' kWh';
            document.getElementById('e-total').innerText = ((p.simData.targetKwh * p.simData.progress) * p.simData.priceKwh).toFixed(2) + ' €';
        } else { ['e-prix', 'e-temps', 'e-qtedem', 'e-qterest', 'e-total'].forEach(id => document.getElementById(id).innerText = '--'); }
    } else {
        boxCarb.classList.remove('disabled-box'); boxElec.classList.add('disabled-box');
        if ((p.utilisee || p.attentePaiement) && p.simData) {
            document.getElementById('c-type').innerText = p.simData.fuelName;
            document.getElementById('c-prix').innerText = p.simData.priceL.toFixed(2) + ' €/L';
            const carb = dbCarburants.find(c => c.id == p.simData.carId);
            document.getElementById('c-min-livrable').innerText = carb ? carb.min_livrable + ' L' : '--';
            let servie = (p.simData.targetLiters * p.simData.progress).toFixed(1);
            document.getElementById('c-qte').innerText = servie + ' L';
            document.getElementById('c-total').innerText = (servie * p.simData.priceL).toFixed(2) + ' €';
        } else { ['c-type', 'c-prix', 'c-min-livrable', 'c-qte', 'c-total'].forEach(id => document.getElementById(id).innerText = '--'); }
    }
}

window.envoyerEnCaisse = function(id) {
    const p = pompes.find(x => x.id === id);
    if (!p || !p.attentePaiement || p.envoyeEnCaisse) return;

    let isFuel = p.type === 'fuel';
    let qteLivre = isFuel ? p.simData.targetLiters : p.simData.targetKwh;
    let totalPaye = isFuel ? (qteLivre * p.simData.priceL) : (qteLivre * p.simData.priceKwh);

    p.envoyeEnCaisse = true;
    saveState();
    
    const scanIframe = window.parent.document.getElementById('iframe-scan');
    if(scanIframe) {
        scanIframe.contentWindow.postMessage({
            action: 'ADD_MANUAL_PUMP',
            pump_id: p.id,
            car_id: p.simData.carId,
            fuelName: p.simData.fuelName,
            liters: qteLivre,
            total: totalPaye.toFixed(2)
        }, '*');
    }
    
    updateDetailView();
    renderPumpList();
};

window.toggleEtatPompe = function() {
    const p = pompes.find(x => x.id === selectedId); 
    if (!p) return;
    
    if (p.active) {
        document.getElementById('modal-confirm-eteindre').classList.remove('hidden');
    } else {
        executerChangementEtatPompe(p);
    }
};

window.confirmEteindreBorne = function() {
    document.getElementById('modal-confirm-eteindre').classList.add('hidden');
    const p = pompes.find(x => x.id === selectedId); 
    if (p) executerChangementEtatPompe(p);
};

window.cancelEteindreBorne = function() {
    document.getElementById('modal-confirm-eteindre').classList.add('hidden');
};

function executerChangementEtatPompe(p) {
    p.active = !p.active;
    if(!p.active) { 
        p.utilisee = false; 
        p.attentePaiement = false; 
        p.envoyeEnCaisse = false;
        if(p.simTimer) clearInterval(p.simTimer); 
        p.simTimer = null; 
        p.simData = null; 
    }
    saveState();
}

let pompeEnPanneTemp = null;
window.simulerPanne = function() {
    const activePompes = pompes.filter(p => p.active);
    if(activePompes.length === 0) { alert("Toutes les pompes sont déjà inactives."); return; }
    const p = activePompes[Math.floor(Math.random() * activePompes.length)];
    p.active = false; p.utilisee = false; p.attentePaiement = false; p.envoyeEnCaisse = false;
    if(p.simTimer) { clearInterval(p.simTimer); p.simTimer = null; p.simData = null; }
    pompeEnPanneTemp = p.id; saveState();
    document.getElementById('nom-panne').innerText = p.label; document.getElementById('modal-panne').classList.remove('hidden');
};

window.voirDetailsPanne = function() { document.getElementById('modal-panne').classList.add('hidden'); selectedId = pompeEnPanneTemp; saveState(); };
window.closeModals = function() { document.querySelectorAll('.modal-overlay').forEach(m => m.classList.add('hidden')); };

window.simulerClient = function() {
    const p = pompes.find(x => x.id === selectedId);
    if(!p.active) { alert("Impossible : Cette borne est éteinte !"); return; }
    if(p.utilisee || p.attentePaiement) { alert("Une simulation est déjà en cours ou en attente de paiement !"); return; }
    
    p.utilisee = true; 
    let fName = '--', pPrice = p.subtype.includes('Rapide') ? 0.60 : 0.30, carId = 1;
    
    if (p.type === 'fuel' && dbCarburants.length > 0) {
        const r = dbCarburants[Math.floor(Math.random() * dbCarburants.length)];
        fName = r.nom; pPrice = parseFloat(r.prix); carId = r.id;
    }
    
    p.simData = {
        progress: 0, targetLiters: (Math.random() * 40 + 10).toFixed(1), targetKwh: (Math.random() * 30 + 10).toFixed(1),
        fuelName: fName, carId: carId, priceL: pPrice, priceKwh: pPrice, timeTotal: 10, timeElapsed: 0
    };
    
    renderPumpList(); updateDetailView();
    
    p.simTimer = setInterval(() => {
        p.simData.timeElapsed += 0.2; p.simData.progress = p.simData.timeElapsed / p.simData.timeTotal;
        
        if (p.simData.progress >= 1) {
            p.simData.progress = 1; clearInterval(p.simTimer); p.simTimer = null;
            if(selectedId === p.id) updateDetailView(); renderPumpList(); 
            
            let isFuel = p.type === 'fuel';
            let qteLivre = isFuel ? p.simData.targetLiters : p.simData.targetKwh;
            let totalPaye = isFuel ? (qteLivre * p.simData.priceL) : (qteLivre * p.simData.priceKwh);
            
            if (isFuel && p.simData.carId) {
                fetch('../../../../api/update_stock.php', {
                    method: 'POST',
                    headers: {'Content-Type': 'application/json'},
                    body: JSON.stringify({ car_id: p.simData.carId, litres: qteLivre })
                }).then(() => fetchGaugesData()); 
            }

            if (p.subtype.includes('Caisse')) {
                p.attentePaiement = true;
                p.envoyeEnCaisse = false;
                saveState();
            } else {
                let modeAleatoire = Math.random() > 0.5 ? 'CB' : 'CCE'; 
                let payload = {
                    mode: modeAleatoire, 
                    total: totalPaye.toFixed(2), 
                    num_caisse: null,
                    num_pompe: p.id,
                    panier: [{
                        is_energy: true, energy_type: p.type,
                        car_id: isFuel ? p.simData.carId : null,
                        elec_id: !isFuel ? (p.subtype.includes('Rapide') ? 1 : 2) : null,
                        qte: qteLivre
                    }]
                };
                
                fetch('../../../../api/create_transaction.php', { method: 'POST', body: JSON.stringify(payload) })
                    .then(res => res.json())
                    .then(data => {
                        const transIframe = window.parent.document.getElementById('iframe-transactions');
                        if(transIframe) transIframe.contentWindow.postMessage({ action: 'RELOAD_TRANSACTIONS' }, '*');
                    });

                setTimeout(() => { p.utilisee = false; p.simData = null; saveState(); fetchGaugesData(); }, 3000);
            }
        } else { if(selectedId === p.id) updateDetailView(); }
    }, 200);
};