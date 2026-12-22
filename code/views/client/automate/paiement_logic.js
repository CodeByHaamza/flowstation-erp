/* Le paiement à l'automate. L'énergie choisie est dans l'adresse ; le serveur garde l'autorisation, puis la page du service prend la suite. */

const demande = new URLSearchParams(location.search);
const PAGE_DU_SERVICE = { carburant: 'pompe.php', electricite: 'borne.php' };

let moyen = '';          // 'cb' ou 'cce'
let code = '';
let carteInseree = false;
let occupe = false;

if (!PAGE_DU_SERVICE[demande.get('type')]) {
    window.location.replace('index.php');
}

window.choisirPaiement = function(choix) {
    moyen = choix.toLowerCase();
    elt('ecran-choix').style.display = 'none';
    elt(`ecran-${moyen}`).style.display = 'block';
    elt('input-cce-id-borne').value = '';
    ecran(moyen === 'cb' ? 'INSÉRER CARTE' : 'CARTE PRO SVP');
    setTimeout(() => elt('tpe-drawer').classList.add('open'), 100);
};

window.retourChoix = function() {
    if (occupe) return;
    elt('tpe-drawer').classList.remove('open');
    ['ecran-cb', 'ecran-cce'].forEach((id) => { elt(id).style.display = 'none'; });
    elt('ecran-choix').style.display = 'block';
    poserCarte(false);
};

function ecran(message, etat = '') {
    elt('tpe-display').innerText = message;
    elt('tpe-display').className = etat;
}

function poserCarte(inseree) {
    carteInseree = inseree;
    code = '';
    elt('tpe-card-obj').classList.toggle('inserted', inseree);
    elt('btn-insert-card').innerText = inseree ? '👇 RETIRER CARTE' : '👆 INSÉRER CARTE';
    elt('btn-insert-card').style.backgroundColor = inseree ? '#c0392b' : '#f39c12';
}

function demanderCode() {
    code = '';
    occupe = false;
    ecran('CODE : ');
}

function refuser(message, ensuite) {
    occupe = true;
    ecran(message, 'error');
    setTimeout(() => {
        occupe = false;
        ensuite();
    }, 2000);
}

function recommencer() {
    poserCarte(false);
    ecran(moyen === 'cb' ? 'INSÉRER CARTE' : 'CARTE PRO SVP');
}

window.gererCarte = async function() {
    if (occupe) return;
    if (carteInseree) {
        recommencer();
        return;
    }
    const carte = elt('input-cce-id-borne').value.trim();
    if (moyen === 'cce' && !carte) {
        alert('Saisissez d\'abord votre numéro de carte sur l\'écran de la borne.');
        return;
    }
    poserCarte(true);
    occupe = true;
    ecran('LECTURE PUCE...');
    try {
        if (moyen === 'cce' && (await lire('cartes', 'etat', { carte })).sans_code) {
            refuser('CODE À CRÉER EN CAISSE', recommencer);
        } else {
            demanderCode();
        }
    } catch (erreur) {
        refuser(ecranRefus(erreur), recommencer);
    }
};

window.tpePress = function(chiffre) {
    if (!carteInseree || occupe || code.length === 4) return;
    code += chiffre;
    ecran(`CODE : ${'*'.repeat(code.length)}`);
};

window.tpeCancel = function() {
    if (carteInseree && !occupe) demanderCode();
};

window.tpeValidate = async function() {
    if (!carteInseree || occupe) return;
    if (code.length < 4) {
        refuser('CODE INCOMPLET', demanderCode);
        return;
    }
    occupe = true;
    ecran('VÉRIFICATION...');
    try {
        const carte = moyen === 'cce' ? { carte: elt('input-cce-id-borne').value.trim() } : {};
        await faire('automate', 'payer', { type: demande.get('type'), id: demande.get('id'), moyen, code, ...carte });
        ecran('PAIEMENT ACCEPTÉ ✅', 'success');
        setTimeout(() => ecran('RETIREZ CARTE', 'success'), 1200);
        setTimeout(() => { window.location.replace(PAGE_DU_SERVICE[demande.get('type')]); }, 2400);
    } catch (erreur) {
        refuser(ecranRefus(erreur), erreur.motif === 'code' ? demanderCode : recommencer);
    }
};
