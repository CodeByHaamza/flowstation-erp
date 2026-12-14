// views/client/automate/automate_logic.js

// --- NAVIGATION PRINCIPALE ---

function choisirTypeEnergie(type) {
    if (type === 'electric') {
        // Redirection vers la borne électrique
        window.location.href = 'borne.php';
    } else if (type === 'fuel') {
        // On reste sur la même page, on masque le choix et on affiche la liste
        document.getElementById('step-choice').style.display = 'none';
        document.getElementById('step-fuel-list').style.display = 'block';
        
        // On s'assure que les carburants sont chargés
        loadCarburants();
    }
}

function retourChoixEnergie() {
    // Retour à l'état initial
    document.getElementById('step-fuel-list').style.display = 'none';
    document.getElementById('step-choice').style.display = 'flex';
}

// --- CHARGEMENT DES CARBURANTS (API) ---
async function loadCarburants() {
    const container = document.getElementById('carburants-list');
    if (!container) return;

    try {
        const response = await fetch('../../../api/get_carburants.php');
        const result = await response.json();

        if (result.status === 'success') {
            container.innerHTML = ''; 
            
            // On ne garde que le Fuel
            const fuelsOnly = result.data.filter(item => item.type === 'fuel');

            if(fuelsOnly.length === 0) {
                container.innerHTML = "<p>Aucun carburant disponible</p>";
                return;
            }

            fuelsOnly.forEach(carburant => {
                const div = document.createElement('div');
                div.className = 'card-carburant';
                
                if (!carburant.disponible) {
                    div.classList.add('disabled');
                    div.innerHTML = `
                        <span>${carburant.nom}</span>
                        <br><small>${parseFloat(carburant.prix).toFixed(2)}€/L</small>
                        <span class="txt-indisponible">Indisponible</span>
                    `;
                } else {
                    div.innerHTML = `
                        <span>${carburant.nom}</span>
                        <br><small>${parseFloat(carburant.prix).toFixed(2)}€/L</small>
                    `;
                    div.onclick = () => {
                        window.location.href = `pompe.php?id=${carburant.id}`;
                    };
                }
                container.appendChild(div);
            });
        }
    } catch (error) {
        console.error("Erreur API", error);
        container.innerHTML = "<p>Erreur de connexion</p>";
    }
}

let intervalRemplissage;
let litresActuels = 0;
let capaciteReservoir = 0;
let carburantId = null;
let prixUnitaire = 0;
let isFilling = false;
let timerRefusAuto;

function choisirTypeEnergie(type) {
    if (type === 'electric') window.location.href = 'borne.php';
    else if (type === 'fuel') {
        document.getElementById('step-choice').style.display = 'none';
        document.getElementById('step-fuel-list').style.display = 'block';
        loadCarburants();
    }
}

function retourChoixEnergie() {
    document.getElementById('step-fuel-list').style.display = 'none';
    document.getElementById('step-choice').style.display = 'flex';
}

async function loadCarburants() {
    const container = document.getElementById('carburants-list');
    if (!container) return;
    try {
        const response = await fetch('../../../api/get_carburants.php');
        const result = await response.json();
        if (result.status === 'success') {
            container.innerHTML = ''; 
            result.data.filter(item => item.type === 'fuel').forEach(carburant => {
                const div = document.createElement('div');
                div.className = 'card-carburant' + (carburant.disponible ? '' : ' disabled');
                div.innerHTML = `<span>${carburant.nom}</span><br><small>${parseFloat(carburant.prix).toFixed(2)}€/L</small>`;
                if (carburant.disponible) div.onclick = () => window.location.href = `pompe.php?id=${carburant.id}`;
                container.appendChild(div);
            });
        }
    } catch (e) { console.error(e); }
}

async function initPompe() {
    const etapePaiement = document.getElementById('etape-paiement');
    if (!etapePaiement) return; 
    const urlParams = new URLSearchParams(window.location.search);
    carburantId = urlParams.get('id');
    if(!carburantId) { window.location.href = 'index.php'; return; }

    try {
        const response = await fetch('../../../api/get_carburants.php');
        const json = await response.json();
        if(json.status === 'success') {
            const carburant = json.data.find(c => c.id == carburantId);
            if(carburant) {
                prixUnitaire = parseFloat(carburant.prix);
                document.getElementById('display-nom-carburant').innerText = carburant.nom;
                document.getElementById('display-prix-litre').innerText = prixUnitaire.toFixed(2);
            }
        }
    } catch(e) { console.error(e); }

    if(urlParams.get('paye') === 'true') {
        document.getElementById('etape-paiement').style.display = 'none';
        document.getElementById('etape-pompe').style.display = 'flex';
        capaciteReservoir = Math.floor(Math.random() * 40) + 20;
    } else {
        document.getElementById('btn-simuler-paiement').onclick = () => {
            const urlRetour = `pompe.php?id=${carburantId}&paye=true`;
            window.location.href = `paiement.php?redirect=${encodeURIComponent(urlRetour)}`;
        };
    }

    const btnServir = document.getElementById('btn-servir');
    btnServir.onmousedown = btnServir.ontouchstart = (e) => { e.preventDefault(); startFilling(); };
    btnServir.onmouseup = btnServir.onmouseleave = btnServir.ontouchend = stopFilling;

    document.getElementById('btn-ranger').onclick = () => { stopFilling(); if(litresActuels > 0) terminerPlein(); };
    document.getElementById('btn-test-plein').onclick = () => { stopFilling(); litresActuels = 40; updateDisplay(40, 40*prixUnitaire); terminerPlein(); };
    document.getElementById('btn-ok').onclick = proposerRecuAutomate;
}

function startFilling() {
    if (litresActuels >= capaciteReservoir || isFilling) return;
    isFilling = true;
    document.getElementById('btn-ranger').disabled = false;
    intervalRemplissage = setInterval(() => {
        litresActuels += 0.08;
        if (litresActuels >= capaciteReservoir) {
            litresActuels = capaciteReservoir;
            stopFilling();
            document.getElementById('msg-reservoir').style.display = 'block';
        }
        updateDisplay(litresActuels, litresActuels * prixUnitaire);
    }, 50);
}

function stopFilling() { clearInterval(intervalRemplissage); isFilling = false; }
function updateDisplay(l, t) { document.getElementById('display-volume').innerText = l.toFixed(2); document.getElementById('display-total').innerText = t.toFixed(2); }

async function terminerPlein() {
    stopFilling();
    document.querySelectorAll('.btn-action-pump').forEach(b => b.disabled = true);
    document.getElementById('modal-fin').style.display = 'flex';
    document.getElementById('fin-litres').innerText = litresActuels.toFixed(2);
    document.getElementById('fin-total').innerText = (litresActuels * prixUnitaire).toFixed(2);
    try { await fetch('../../../api/update_stock.php', { method: 'POST', body: JSON.stringify({ car_id: carburantId, litres: litresActuels }) }); } catch(e) {}
}

function proposerRecuAutomate() {
    document.getElementById('modal-fin').style.display = 'none';
    document.getElementById('view-m5-automate').style.display = 'flex';
    timerRefusAuto = setTimeout(quitterAutomate, 60000);
}

function lancerSequenceImpressionAutomate() {
    clearTimeout(timerRefusAuto);
    document.getElementById('view-m5-automate').style.display = 'none';
    if (Math.random() < 0.2) document.getElementById('view-m6-automate').style.display = 'flex';
    else {
        const now = new Date();
        document.getElementById('r-date').innerText = now.toLocaleString();
        document.getElementById('r-items-automate').innerHTML = `<div class="r-item"><span>${document.getElementById('display-nom-carburant').innerText}</span><span>${litresActuels.toFixed(2)} L</span></div><div style="font-size:0.7em;">Prix/L: ${prixUnitaire.toFixed(2)}€</div>`;
        document.getElementById('r-total-automate').innerText = (litresActuels * prixUnitaire).toFixed(2) + " €";
        document.getElementById('receipt-anim-container').classList.remove('hidden');
        document.getElementById('printable-area').classList.add('anim-print');
        setTimeout(() => { window.print(); setTimeout(quitterAutomate, 2000); }, 2000);
    }
}

function quitterAutomate() { clearTimeout(timerRefusAuto); window.location.href = 'index.php'; }
document.addEventListener('DOMContentLoaded', initPompe);