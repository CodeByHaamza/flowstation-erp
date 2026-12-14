// views/client/automate/borne_logic.js

// --- VARIABLES ---
const PRIX_KWH_RAPIDE = 0.60;
const PRIX_KWH_LENT = 0.30;
const CAPACITE_BATTERIE_KWH = 50; 
const KWH_PAR_KM = 0.15; 

let etat = {
    vitesse: 'rapide', 
    typeChoix: 'montant', 
    prixKwh: 0.60,
    batterieInitialePct: Math.floor(Math.random() * 40) + 10, 
    cibleKwh: 0, kwhLivres: 0, prixActuel: 0, tempsEcouleSec: 0,
    intervalCharge: null
};

// --- NAVIGATION ---
// Cette fonction est appelée par les boutons "Retour" du HTML
window.showScreen = function(id) {
    document.querySelectorAll('.step-screen').forEach(el => el.style.display = 'none');
    document.getElementById(id).style.display = 'flex';
};

// --- INIT ---
document.addEventListener('DOMContentLoaded', () => {
    // 10% de chance d'être en panne
    if (Math.random() < 0.10) {
        showScreen('ecran-panne');
    } else {
        showScreen('ecran-accueil');
    }
});

// --- BUTTONS LOGIC ---
document.getElementById('btn-nouvelle-charge').onclick = () => showScreen('ecran-vitesse');

document.getElementById('btn-rapide').onclick = () => {
    etat.vitesse = 'rapide';
    etat.prixKwh = PRIX_KWH_RAPIDE;
    showScreen('ecran-choix');
};
document.getElementById('btn-lente').onclick = () => {
    etat.vitesse = 'lent';
    etat.prixKwh = PRIX_KWH_LENT;
    showScreen('ecran-choix');
};

document.getElementById('btn-choix-montant').onclick = () => {
    etat.typeChoix = 'montant';
    showScreen('ecran-montant');
};
document.getElementById('btn-choix-charge').onclick = () => {
    etat.typeChoix = 'pourcentage';
    document.getElementById('slider-pourcentage').oninput = function() {
        document.getElementById('display-pourcentage').value = this.value;
    }
    showScreen('ecran-pourcentage');
};

// Validation Montant
document.getElementById('btn-valider-montant').onclick = () => {
    const montantDemande = parseFloat(document.getElementById('input-montant').value);
    if(montantDemande <= 0) return;
    etat.cibleKwh = montantDemande / etat.prixKwh;
    verifierCapaciteMax();
    demarrerCharge();
};

// Validation Pourcentage
document.getElementById('btn-valider-pourcentage').onclick = () => {
    const pctDemande = parseFloat(document.getElementById('slider-pourcentage').value);
    etat.cibleKwh = CAPACITE_BATTERIE_KWH * (pctDemande / 100);
    verifierCapaciteMax();
    demarrerCharge();
};

function verifierCapaciteMax() {
    const maxKwhPossible = CAPACITE_BATTERIE_KWH * ((100 - etat.batterieInitialePct) / 100);
    if(etat.cibleKwh > maxKwhPossible) etat.cibleKwh = maxKwhPossible;
}

window.showScreen = function(id) {
    document.querySelectorAll('.step-screen').forEach(el => el.style.display = 'none');
    document.getElementById(id).style.display = 'flex';
};

document.addEventListener('DOMContentLoaded', () => { showScreen('ecran-accueil'); });

document.getElementById('btn-nouvelle-charge').onclick = () => showScreen('ecran-vitesse');
document.getElementById('btn-rapide').onclick = () => { etat.vitesse = 'rapide'; etat.prixKwh = PRIX_KWH_RAPIDE; showScreen('ecran-choix'); };
document.getElementById('btn-lente').onclick = () => { etat.vitesse = 'lent'; etat.prixKwh = PRIX_KWH_LENT; showScreen('ecran-choix'); };
document.getElementById('btn-choix-montant').onclick = () => showScreen('ecran-montant');

document.getElementById('btn-valider-montant').onclick = () => {
    etat.cibleKwh = parseFloat(document.getElementById('input-montant').value) / etat.prixKwh;
    demarrerCharge();
};

function demarrerCharge() {
    showScreen('ecran-en-charge');
    etat.intervalCharge = setInterval(() => {
        etat.kwhLivres += (etat.vitesse === 'rapide' ? 0.5 : 0.1);
        etat.tempsEcouleSec += 60;
        if (etat.kwhLivres >= etat.cibleKwh) terminerCharge();
        else {
            document.getElementById('info-prix').innerText = (etat.kwhLivres * etat.prixKwh).toFixed(2) + " €";
            document.getElementById('info-qte-rest').innerText = (etat.cibleKwh - etat.kwhLivres).toFixed(2) + " kWh";
        }
    }, 200);
}

function terminerCharge() {
    clearInterval(etat.intervalCharge);
    showScreen('ecran-fin');
    const finalP = etat.kwhLivres * etat.prixKwh;
    document.getElementById('fin-prix').innerText = finalP.toFixed(2) + " €";
    document.getElementById('fin-temps').innerText = Math.floor(etat.tempsEcouleSec/60) + " min";

    document.getElementById('btn-payer').onclick = () => {
        showScreen('view-m5-elec');
        etat.timerRecu = setTimeout(() => window.location.href = 'index.php', 60000);
    };
}

window.lancerImpressionElec = function() {
    clearTimeout(etat.timerRecu);
    if (Math.random() < 0.2) document.getElementById('modal-erreur-print-elec').style.display = 'flex';
    else {
        alert("Impression reçu : " + (etat.kwhLivres * etat.prixKwh).toFixed(2) + "€");
        window.location.href = 'index.php';
    }
};

// US8 - Redirection vers la question du reçu après le paiement
document.getElementById('btn-payer').onclick = () => {
    if(prixFinal <= 0) {
        window.location.href = 'index.php';
        return;
    }
    // Après le paiement simulé, on demande le reçu
    showScreen('view-m5-elec');
    
    // Timer 1 min
    etat.timerRecu = setTimeout(() => {
        window.location.href = 'index.php';
    }, 60000);
};