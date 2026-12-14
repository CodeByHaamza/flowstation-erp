// code/views/employe/caisse_logic.js

let panier = []; 
const panierRecu = localStorage.getItem('panier_caisse');
if (panierRecu) { try { panier = JSON.parse(panierRecu); } catch (e) {} }

let totalPanier = 0;
let especesDonnees = [];
let modePaiement = "";

document.addEventListener('DOMContentLoaded', () => { 
    totalPanier = panier.reduce((sum, item) => sum + ((item.price !== undefined ? parseFloat(item.price) : parseFloat(item.prix || 0)) * item.qty), 0);
    const params = new URLSearchParams(window.location.search);
    if(params.get('action') === 'especes') goToM2();
    else if(params.get('action') === 'recap') goToM4(params.get('mode'), 0);
    else goToM2(); 
});

function goToM2() {
    switchView('view-m2'); document.getElementById('step-title').innerText = "Saisie Espèces";
    const basket = document.getElementById('m2-basket-list'); basket.innerHTML = "";
    
    panier.forEach(item => { 
        let itemPrice = item.price !== undefined ? parseFloat(item.price) : parseFloat(item.prix || 0);
        basket.innerHTML += `<div class="basket-item" style="display:flex; justify-content:space-between; margin-bottom:5px;"><span>${item.name}</span> <strong>${(itemPrice * item.qty).toFixed(2)} €</strong></div>`; 
    });
    document.getElementById('m2-total').innerText = totalPanier.toFixed(2) + " €";
    especesDonnees = []; updateCalculs();
}

function addMoney(val) { especesDonnees.push({id: Date.now(), val: val}); updateCalculs(); }
window.removeMoney = function(id) { especesDonnees = especesDonnees.filter(i => i.id !== id); updateCalculs(); };

function updateCalculs() {
    const div = document.getElementById('payment-list-container'); div.innerHTML = "";
    let total = 0;
    especesDonnees.slice().reverse().forEach(i => {
        total += i.val;
        div.innerHTML += `<div class="feed-item" style="display:flex; justify-content:space-between; margin-bottom:5px; border-bottom: 1px dashed #ccc; padding-bottom: 2px;"><span>+ ${i.val.toFixed(2)} €</span><span style="color:red;cursor:pointer;" onclick="removeMoney(${i.id})">❌</span></div>`;
    });
    let reste = parseFloat((total - totalPanier).toFixed(2));
    const res = document.getElementById('m2-monnaie'), bg = document.getElementById('bg-result');
    if(reste >= 0) { res.innerText = "Rendre : " + reste.toFixed(2) + " €"; bg.style.background = "#27ae60"; } 
    else { res.innerText = "Manque : " + Math.abs(reste).toFixed(2) + " €"; bg.style.background = "#c0392b"; }
}

function tryValidateM2() {
    let total = parseFloat(especesDonnees.reduce((a,b)=>a+b.val,0).toFixed(2));
    if(total < totalPanier) { 
        document.getElementById('m3-message').innerText = "Il manque " + (totalPanier-total).toFixed(2) + " €"; 
        document.getElementById('view-m3').classList.remove('hidden'); 
    } else { 
        let pompeAssociee = null;
        let itemPompe = panier.find(item => item.pump_id);
        if (itemPompe) { pompeAssociee = itemPompe.pump_id; }

        fetch('../../../../api/create_transaction.php', {
            method: 'POST', 
            body: JSON.stringify({ 
                mode: 'ESPECE', 
                total: totalPanier, 
                num_caisse: 1, 
                num_pompe: pompeAssociee, // NOUVEAU
                panier: panier 
            })
        })
        .then(res => res.json())
        .then(data => {
            const transIframe = window.parent.document.getElementById('iframe-transactions');
            if(transIframe) transIframe.contentWindow.postMessage({ action: 'RELOAD_TRANSACTIONS' }, '*');
            
            // LIBÉRATION DE LA POMPE MANUELLE APRÈS PAIEMENT CASH
            panier.forEach(item => {
                if (item.pump_id) {
                    const iframePompes = window.parent.document.getElementById('iframe-pompes');
                    if (iframePompes) iframePompes.contentWindow.postMessage({action: 'FREE_PUMP', pump_id: item.pump_id}, '*');
                }
            });

            goToM4("ESPECE", total - totalPanier);
        });
    }
}

function goToM4(mode, rendu) {
    switchView('view-m4'); modePaiement = mode; document.getElementById('step-title').innerText = "Validation";
    document.getElementById('m4-panier').innerHTML = panier.map(item => {
        let itemPrice = item.price !== undefined ? parseFloat(item.price) : parseFloat(item.prix || 0);
        return `<div style="margin-bottom:5px; font-size: 0.9em;">${item.name} - ${(itemPrice * item.qty).toFixed(2)} €</div>`;
    }).join('');
    
    document.getElementById('m4-mode').innerText = mode;
    if(mode === "ESPECE") document.getElementById('m4-paiement').innerHTML = "Reçu : " + (totalPanier + rendu).toFixed(2) + " €";
    else document.getElementById('m4-paiement').innerHTML = "Transaction Électronique Validée ✅";
    
    document.getElementById('m4-rendu').innerText = rendu.toFixed(2) + " €"; document.getElementById('m4-total-final').innerText = totalPanier.toFixed(2) + " €";
    const now = new Date(); document.getElementById('r-date').innerText = now.toLocaleString();
    prepareReceipt(mode, rendu);
}

function prepareReceipt(mode, rendu) {
    document.getElementById('r-items').innerHTML = panier.map(item => {
        let itemPrice = item.price !== undefined ? parseFloat(item.price) : parseFloat(item.prix || 0);
        return `<div style="display:flex; justify-content:space-between; font-size:0.9em; margin-bottom:5px;"><span>${item.name}</span><strong>${(itemPrice * item.qty).toFixed(2)} €</strong></div>`;
    }).join('');
    document.getElementById('r-total').innerText = totalPanier.toFixed(2) + " €"; document.getElementById('r-mode').innerText = mode + " (Rendu: " + rendu.toFixed(2) + " €)";
}

function goToM5_PrintQuestion() { document.getElementById('view-m5').classList.remove('hidden'); }
function lancerSequenceImpression() { document.getElementById('view-m5').classList.add('hidden'); const animBox = document.getElementById('receipt-anim-container'), paper = document.getElementById('printable-area'); animBox.classList.remove('hidden'); paper.classList.add('anim-print'); setTimeout(() => { window.print(); setTimeout(() => { finTransaction(); }, 1000); }, 2000); }
function finTransaction() { localStorage.removeItem('panier_caisse'); window.location.href = '../scan/scan.php'; }
function switchView(id) { document.querySelectorAll('.view').forEach(v => { v.classList.remove('active'); v.classList.add('hidden'); }); document.getElementById(id).classList.remove('hidden'); document.getElementById(id).classList.add('active'); }
function closeM3() { document.getElementById('view-m3').classList.add('hidden'); }