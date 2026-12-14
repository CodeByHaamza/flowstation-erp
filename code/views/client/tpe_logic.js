// views/client/tpe_logic.js

let etat = "OFF"; 
let montant = 0;
let codeSaisi = "";
let tentatives = 0;
const MAX_TENTATIVES = 3;
let carteEstInseree = false;

let intentionSIG = "NONE"; 
let cceStep = "NONE"; 
let cceCodeTemp = ""; 
let currentCceId = 1; 
let currentCceCode = ""; 

function afficherEcran(message) { document.getElementById("screen-content").innerHTML = message; }

function demarrerPaiementCaisse() {
    montant = document.getElementById("montant-sig").value;
    if(montant <= 0) { alert("Montant invalide"); return; }
    if (carteEstInseree || cceStep !== "NONE") { afficherEcran("OPÉRATION<br>EN COURS"); return; }
    intentionSIG = "PAYER_CAISSE"; etat = "ATTENTE_CARTE";
    afficherEcran(`A PAYER: ${montant} €<br>INSERER CB OU<br>SCANNER CCE`);
}

function preparerRechargeCCE() {
    montant = parseFloat(document.getElementById("montant-recharge").value);
    if(isNaN(montant) || montant <= 0) { alert("Montant invalide"); return; }
    
    // DEMANDE AU SERVEUR LE MINIMUM CONFIGURÉ
    fetch('../../api/gerant_tarifs.php?action=get_all')
        .then(res => res.json())
        .then(data => {
            let minCce = 10;
            if (data.status === 'success' && data.data.min_cce) {
                minCce = parseFloat(data.data.min_cce);
            }
            
            if (montant < minCce) {
                alert("Le montant minimum pour recharger la carte CCE est de " + minCce + " €.");
                return; 
            }

            if (carteEstInseree || cceStep !== "NONE") { afficherEcran("OPÉRATION<br>EN COURS"); return; }
            
            intentionSIG = "RECHARGER_CCE"; 
            etat = "ATTENTE_CARTE";
            afficherEcran(`RECHARGE: ${montant} €<br>SCANNER CCE`);
        }).catch(err => alert("Erreur serveur lors de la vérification."));
}

function activerModeAutomate() {
    if (carteEstInseree || cceStep !== "NONE") { afficherEcran("OPÉRATION<br>EN COURS"); return; }
    intentionSIG = "PAYER_AUTOMATE"; etat = "ATTENTE_CARTE";
    afficherEcran("PAIEMENT 24/24<br>INSERER CB OU<br>SCANNER CCE");
}

function envoyerMontantFinal() {
    if (etat !== "SERVING" && etat !== "SERVING_CCE") { alert("La pompe n'est pas activée !"); return; }
    
    let litres = document.getElementById("litres-pris").value;
    montant = (litres * 1.85).toFixed(2);
    afficherEcran(`PRIX TOTAL :<br>${montant} €`);
    
    setTimeout(() => { 
        afficherEcran("DEBIT EN COURS..."); 
        setTimeout(() => { 
            if (etat === "SERVING_CCE") {
                fetch('../../api/cce.php', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: `action=debit&cce_id=${currentCceId}&code=${currentCceCode}&montant=${montant}` })
                .then(res => res.json())
                .then(data => {
                    if (data.status === 'success') {
                        afficherEcran(`PAIEMENT OK<br>RESTE: ${data.nouveau_solde} Pts`);
                    } else {
                        afficherEcran("ERREUR DEBIT<br>VOIR CAISSE");
                    }
                    etat = "OFF"; setTimeout(() => afficherEcran("EN ATTENTE..."), 3000);
                });
            } else {
                afficherEcran("PAIEMENT OK<br>BONNE ROUTE !"); 
                etat = "OFF"; setTimeout(() => afficherEcran("EN ATTENTE..."), 3000); 
            }
        }, 2000); 
    }, 2000);
}

function gererCarte() {
    const cardElement = document.getElementById('fake-card');
    const btnAction = document.getElementById('btn-insert-remove');

    if (!carteEstInseree) {
        if (etat !== "ATTENTE_CARTE") { alert("Activez d'abord le TPE via le SIG."); return; }
        if (intentionSIG === "RECHARGER_CCE") { alert("Pour une recharge, scannez la CCE !"); return; } 
        
        cardElement.classList.add('visible'); setTimeout(() => { cardElement.classList.add('inserted'); }, 100);
        carteEstInseree = true; btnAction.innerText = "👇 RETIRER CB"; btnAction.style.background = "#e74c3c";
        etat = "CODE"; codeSaisi = ""; tentatives = 0;
        afficherEcran("LECTURE PUCE..."); setTimeout(() => afficherEcran("ENTRER CODE CB:<br>_ _ _ _"), 1500);
    } else {
        cardElement.classList.remove('inserted'); setTimeout(() => { cardElement.classList.remove('visible'); }, 800);
        carteEstInseree = false; btnAction.innerText = "👆 INSÉRER CB"; btnAction.style.background = "#ff9800";
        if (etat === "WAIT_REMOVE_FOR_GAS") { afficherEcran("SERVEZ-VOUS<br>⛽"); etat = "SERVING"; } 
        else if (etat === "OFF" || etat === "FINI") { afficherEcran("AU REVOIR"); setTimeout(() => { if(!carteEstInseree && cceStep === "NONE") afficherEcran("EN ATTENTE..."); }, 3000); etat = "OFF"; } 
        else { etat = "OFF"; afficherEcran("ANNULÉ"); setTimeout(() => afficherEcran("EN ATTENTE..."), 2000); }
    }
}

function scannerCarteCCE() {
    if (carteEstInseree || etat === "CODE") { alert("Opération CB en cours !"); return; }
    if (intentionSIG === "NONE") { alert("Sélectionnez d'abord une action sur le SIG (Encaisser ou Recharger)"); return; }
    
    let inputId = prompt("Simulation Scan : Entrez l'ID de la carte CCE", currentCceId);
    if (!inputId) return;
    currentCceId = parseInt(inputId);

    const laser = document.getElementById('laser');
    laser.classList.add('active'); setTimeout(() => laser.classList.remove('active'), 1000);
    afficherEcran("LECTURE CCE...");
    
    fetch(`../../api/cce.php?action=check&cce_id=${currentCceId}`)
    .then(res => res.json())
    .then(data => {
        if (data.status === 'error') { afficherEcran("CARTE INCONNUE"); cceStep = "NONE"; intentionSIG = "NONE"; setTimeout(() => afficherEcran("EN ATTENTE..."), 3000); return; }
        if (data.needs_code) { cceStep = "SETUP_1"; codeSaisi = ""; afficherEcran("CREER CODE CCE:<br>_ _ _ _"); } 
        else { cceStep = "VERIFY"; codeSaisi = ""; tentatives = 0; afficherEcran("CODE CCE:<br>_ _ _ _"); }
    }).catch(err => afficherEcran("ERREUR RÉSEAU"));
}

function pressKey(chiffre) {
    if ((etat === "CODE" && carteEstInseree) || cceStep !== "NONE") {
        if (codeSaisi.length < 4) {
            codeSaisi += chiffre;
            let titre = (cceStep === "SETUP_1" || cceStep === "SETUP_2") ? "CREER CODE :" : "CODE :";
            afficherEcran(`${titre}<br>` + "*".repeat(codeSaisi.length));
        }
    }
}

function actionCancel() {
    if (etat !== "OFF" || cceStep !== "NONE") {
        afficherEcran("ANNULATION...");
        etat = "FINI"; cceStep = "NONE"; intentionSIG = "NONE";
        setTimeout(() => afficherEcran("EN ATTENTE..."), 2000);
    }
}

function actionValider() {
    if (etat === "CODE" && codeSaisi.length === 4 && carteEstInseree) {
        afficherEcran("AUTORISATION...");
        let actionAPI = (intentionSIG === "PAYER_AUTOMATE") ? "pre_auth" : "paiement";
        fetch('../../api/banque.php', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: `code=${codeSaisi}&montant=${montant}&action=${actionAPI}` })
        .then(res => res.json()).then(data => traiterReponseBanque(data)); return;
    }

    if (cceStep === "SETUP_1" && codeSaisi.length === 4) { cceCodeTemp = codeSaisi; codeSaisi = ""; cceStep = "SETUP_2"; afficherEcran("CONFIRMER CODE:<br>_ _ _ _"); return; }
    if (cceStep === "SETUP_2" && codeSaisi.length === 4) {
        if (codeSaisi === cceCodeTemp) {
            afficherEcran("ENREGISTREMENT...");
            fetch('../../api/cce.php', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: `action=set_code&cce_id=${currentCceId}&code=${codeSaisi}` })
            .then(res => res.json())
            .then(data => { afficherEcran("CODE ENREGISTRÉ<br>RESCANNEZ CARTE"); cceStep = "NONE"; setTimeout(() => afficherEcran("EN ATTENTE..."), 3000); });
        } else { afficherEcran("ERREUR:<br>CODES DIFFERENTS"); cceStep = "NONE"; setTimeout(() => afficherEcran("EN ATTENTE..."), 3000); } return;
    }

    if (cceStep === "VERIFY" && codeSaisi.length === 4) {
        afficherEcran("VERIFICATION...");
        fetch('../../api/cce.php', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: `action=verify&cce_id=${currentCceId}&code=${codeSaisi}` })
        .then(res => res.json())
        .then(data => {
            if (data.status === 'success') {
                if (intentionSIG === "RECHARGER_CCE") { crediterCCE(montant, codeSaisi); } 
                else if (intentionSIG === "PAYER_CAISSE") { payerAvecCCE(montant, codeSaisi); }
                else if (intentionSIG === "PAYER_AUTOMATE") { 
                    afficherEcran("AUTORISATION OK<br>SERVEZ-VOUS ⛽");
                    etat = "SERVING_CCE"; currentCceCode = codeSaisi; cceStep = "NONE"; intentionSIG = "NONE";
                }
            } else {
                tentatives++;
                if (tentatives >= 3) { afficherEcran("CARTE BLOQUÉE"); cceStep = "NONE"; } 
                else { codeSaisi = ""; afficherEcran(`CODE FAUX (${tentatives}/3)<br>_ _ _ _`); }
            }
        });
    }
}

function crediterCCE(montantAjout, codeSecret) {
    afficherEcran("AJOUT CREDIT...");
    fetch('../../api/cce.php', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: `action=credit&cce_id=${currentCceId}&code=${codeSecret}&montant=${montantAjout}` })
    .then(res => res.json())
    .then(data => {
        if (data.status === 'success') {
            afficherEcran("CREDIT OK !"); // Plus de bonus affiché
            setTimeout(() => { 
                afficherEcran(`SOLDE:<br>${data.nouveau_solde} Pts`); 
                cceStep = "NONE"; intentionSIG = "NONE"; 
                setTimeout(() => afficherEcran("EN ATTENTE..."), 4000); 
            }, 3000);
        } else if (data.status === 'error_min') {
            afficherEcran(`ERREUR:<br>MIN ${data.min} € REQUIS`);
            cceStep = "NONE"; intentionSIG = "NONE";
            setTimeout(() => afficherEcran("EN ATTENTE..."), 4000);
        } else { 
            console.error(data.message); // Affiche la vraie erreur dans la console (F12)
            afficherEcran("ERREUR SERVEUR"); 
            cceStep = "NONE"; 
            setTimeout(() => afficherEcran("EN ATTENTE..."), 3000);
        }
    })
    .catch(err => {
        console.error("Erreur JSON ou Réseau:", err);
        afficherEcran("ERREUR RESEAU"); 
        cceStep = "NONE";
        setTimeout(() => afficherEcran("EN ATTENTE..."), 3000);
    });
}

function payerAvecCCE(montantPaiement, codeSecret) {
    afficherEcran("PAIEMENT EN COURS...");
    fetch('../../api/cce.php', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: `action=debit&cce_id=${currentCceId}&code=${codeSecret}&montant=${montantPaiement}` })
    .then(res => res.json())
    .then(data => {
        if (data.status === 'success') {
            afficherEcran("PAIEMENT VALIDE");
            setTimeout(() => { afficherEcran(`RESTE:<br>${data.nouveau_solde} Pts`); cceStep = "NONE"; intentionSIG = "NONE"; setTimeout(() => afficherEcran("EN ATTENTE..."), 4000); }, 2000);
        } else if (data.status === 'no_funds') {
            afficherEcran("REFUSÉ :<br>POINTS INSUFFISANTS"); cceStep = "NONE"; intentionSIG = "NONE"; setTimeout(() => afficherEcran("EN ATTENTE..."), 3000);
        } else { afficherEcran("ERREUR SERVEUR"); cceStep = "NONE"; }
    });
}

function traiterReponseBanque(data) {
    if (data.status === "bad_code") { tentatives++; if (tentatives >= MAX_TENTATIVES) { afficherEcran("CARTE AVALÉE"); etat = "BLOQUE"; } else { codeSaisi = ""; etat = "CODE"; afficherEcran(`CODE FAUX (${tentatives}/${MAX_TENTATIVES})<br>RÉESSAYER`); } return; }
    if (data.status === "no_funds") { afficherEcran("REFUSÉ :<br>SOLDE INSUFFISANT"); etat = "FINI"; return; }
    if (intentionSIG === "PAYER_CAISSE") { afficherEcran("PAIEMENT VALIDÉ<br>RETIRER CARTE"); etat = "FINI"; intentionSIG = "NONE"; } 
    else if (intentionSIG === "PAYER_AUTOMATE") { afficherEcran("AUTORISATION OK<br>RETIRER CARTE"); etat = "WAIT_REMOVE_FOR_GAS"; }
}