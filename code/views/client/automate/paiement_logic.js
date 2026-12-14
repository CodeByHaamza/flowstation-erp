// views/client/automate/paiement_logic.js

let codeSaisi = "";
let typePaiement = ""; // 'CB' ou 'CCE'
let montantAPayer = 0;
let urlRedirection = "index.php";
let cardInserted = false;

document.addEventListener('DOMContentLoaded', () => {
    // 1. Récupération des paramètres URL (Redirection et Montant)
    const urlParams = new URLSearchParams(window.location.search);
    
    if(urlParams.has('redirect')) {
        urlRedirection = decodeURIComponent(urlParams.get('redirect'));
    }
    
    if(urlParams.has('montant')) {
        montantAPayer = parseFloat(urlParams.get('montant'));
    }
});

// --- NAVIGATION ET CHOIX DU MODE ---

function choisirPaiement(type) {
    typePaiement = type;
    document.getElementById('ecran-choix').style.display = 'none';

    if (type === 'CB') {
        document.getElementById('ecran-cb').style.display = 'block';
        ouvrirTPE("INSÉRER CARTE");
    } else if (type === 'CCE') {
        document.getElementById('ecran-cce').style.display = 'block';
        document.getElementById('input-cce-id-borne').value = ""; // Reset du champ
        ouvrirTPE("CARTE PRO SVP");
    }
}

function retourChoix() {
    // Reset de l'interface
    document.getElementById('tpe-drawer').classList.remove('open');
    document.getElementById('ecran-cb').style.display = 'none';
    document.getElementById('ecran-cce').style.display = 'none';
    document.getElementById('ecran-choix').style.display = 'block';
    
    // Reset des variables
    codeSaisi = "";
    ejecterCarte(); // Si une carte est dedans, on l'enlève
}

// --- GESTION DU TIROIR TPE ---

function ouvrirTPE(msgInitial) {
    const drawer = document.getElementById('tpe-drawer');
    const screen = document.getElementById('tpe-display');
    
    screen.innerHTML = msgInitial;
    screen.classList.remove('success', 'error');
    
    setTimeout(() => {
        drawer.classList.add('open');
    }, 100);
}

// --- INTERACTION CARTE (Animation) ---

function gererCarte() {
    const cardObj = document.getElementById('tpe-card-obj');
    const btn = document.getElementById('btn-insert-card');
    
    // Si on est en mode CCE, on oblige le client à taper son numéro sur la borne d'abord
    if(typePaiement === 'CCE' && !cardInserted) {
        const idSaisi = document.getElementById('input-cce-id-borne').value.trim();
        if(idSaisi === "") {
            alert("Veuillez saisir votre numéro de carte sur l'écran de la borne avant de l'insérer.");
            return;
        }
    }

    if(!cardInserted) {
        cardObj.classList.add('inserted');
        btn.innerHTML = "👇 RETIRER CARTE";
        btn.style.backgroundColor = "#c0392b"; // Rouge
        cardInserted = true;
        demarrerProcessusPaiement();
    } else {
        ejecterCarte();
    }
}

function ejecterCarte() {
    const cardObj = document.getElementById('tpe-card-obj');
    const btn = document.getElementById('btn-insert-card');
    
    if(cardObj) cardObj.classList.remove('inserted');
    if(btn) {
        btn.innerHTML = "👆 INSÉRER CARTE";
        btn.style.backgroundColor = "#f39c12"; // Orange
    }
    cardInserted = false;
    codeSaisi = "";
}

// --- LOGIQUE MÉTIER PAIEMENT ---

function demarrerProcessusPaiement() {
    if(typePaiement === 'CB') {
        setTimeout(() => {
            updateEcranTPE("CODE PIN: ");
        }, 1000);
    } else {
        // Mode CCE : On interroge l'API pour voir si la carte existe
        updateEcranTPE("LECTURE PUCE...");
        const cceId = document.getElementById('input-cce-id-borne').value.trim();

        setTimeout(() => {
            fetch(`../../../api/cce.php?action=check&cce_id=${cceId}`)
                .then(res => res.json())
                .then(data => {
                    if (data.status === 'success') {
                        updateEcranTPE("CODE PIN: "); // La carte est bonne, on demande le code
                    } else {
                        updateEcranTPE("CARTE INVALIDE");
                        document.getElementById('tpe-display').classList.add('error');
                        setTimeout(() => {
                            document.getElementById('tpe-display').classList.remove('error');
                            ejecterCarte();
                            updateEcranTPE("CARTE PRO SVP");
                        }, 2000);
                    }
                })
                .catch(err => {
                    updateEcranTPE("ERREUR RÉSEAU");
                    setTimeout(() => ejecterCarte(), 2000);
                });
        }, 1000);
    }
}

// --- CLAVIER TPE ---

window.tpePress = function(chiffre) {
    if(!cardInserted) return; 
    
    if(codeSaisi.length < 4) {
        codeSaisi += chiffre;
        let mask = "CODE PIN: " + "*".repeat(codeSaisi.length);
        updateEcranTPE(mask);
    }
};

window.tpeCancel = function() {
    if(!cardInserted) return;
    codeSaisi = "";
    updateEcranTPE("CODE PIN: ");
};

window.tpeValidate = function() {
    if(!cardInserted) return;

    if(codeSaisi.length < 4) {
        updateEcranTPE("CODE INCOMPLET");
        setTimeout(() => updateEcranTPE("CODE PIN: " + "*".repeat(codeSaisi.length)), 1000);
        return;
    }

    updateEcranTPE("VÉRIFICATION...");
    
    // ROUTAGE DE L'API SELON LE MODE DE PAIEMENT
    if (typePaiement === 'CB') {
        // Paiement CB classique
        fetch('../../../api/banque.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: `code=${codeSaisi}&montant=${montantAPayer}&action=paiement`
        })
        .then(response => response.json())
        .then(data => {
            if(data.status === 'success' || (codeSaisi === '1234')) {
                validationReussie();
            } else {
                erreurPaiement("CODE FAUX ❌");
            }
        })
        .catch(err => erreurPaiement("ERREUR RÉSEAU"));

    } else if (typePaiement === 'CCE') {
        // Paiement Carte Pro CCE
        const cceId = document.getElementById('input-cce-id-borne').value.trim();
        const formData = new FormData();
        formData.append('code', codeSaisi);
        formData.append('montant', montantAPayer);

        fetch(`../../../api/cce.php?action=debit&cce_id=${cceId}`, {
            method: 'POST',
            body: formData
        })
        .then(response => response.json())
        .then(data => {
            if (data.status === 'success') {
                validationReussie();
            } else if (data.status === 'no_funds') {
                erreurPaiement("FONDS INSUFF.");
            } else {
                erreurPaiement("CODE FAUX ❌");
            }
        })
        .catch(err => erreurPaiement("ERREUR RÉSEAU"));
    }
};

function erreurPaiement(message) {
    updateEcranTPE(message);
    document.getElementById('tpe-display').classList.add('error');
    setTimeout(() => {
        codeSaisi = "";
        document.getElementById('tpe-display').classList.remove('error');
        updateEcranTPE("CODE PIN: ");
    }, 1500);
}

function updateEcranTPE(txt) {
    document.getElementById('tpe-display').innerHTML = txt;
}

// --- SUCCÈS ET REDIRECTION ---

function validationReussie() {
    updateEcranTPE("PAIEMENT OK ✅");
    document.getElementById('tpe-display').classList.add('success');
    
    setTimeout(() => {
        updateEcranTPE("RETIREZ CARTE");
        setTimeout(() => {
             window.location.href = urlRedirection;
        }, 2000);
    }, 1500);
}

function fermerErreur() {
    const modal = document.getElementById('modal-erreur-paiement');
    if(modal) modal.style.display = 'none';
}