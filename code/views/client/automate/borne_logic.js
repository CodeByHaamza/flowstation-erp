/* La borne de recharge. Le client choisit sa charge, paie, puis se branche. La charge demandée attend dans l'onglet pendant le paiement. */

const BATTERIE_KWH = 50;
const PUISSANCE = { rapide: 50, lente: 7 };  // En kW
const MINUTES_PAR_SECONDE = 5;               // La charge défile en accéléré
const CLE_CHARGE = 'charge_demandee';

const batterie = Math.floor(Math.random() * 40) + 10;  // En pourcentage, à l'arrivée
let tarifs = {};
let choix = null;     // L'électricité choisie, telle que le catalogue la donne
let recu = null;

window.showScreen = function(id) {
    document.querySelectorAll('.step-screen').forEach((vue) => { vue.style.display = vue.id === id ? 'flex' : 'none'; });
};

document.addEventListener('DOMContentLoaded', async () => {
    try {
        const [{ energies }, { plein }] = await Promise.all([lire('catalogue', 'energies'), lire('automate', 'plein')]);
        energies.filter((e) => e.type === 'electricite').forEach((e) => { tarifs[e.nom.includes('rapide') ? 'rapide' : 'lente'] = e; });
        if (plein?.type === 'electricite') charger(plein, Number(sessionStorage.getItem(CLE_CHARGE)) || 10);
        else showScreen('ecran-accueil');
    } catch {
        showScreen('ecran-panne');
    }
});

elt('btn-nouvelle-charge').onclick = () => showScreen('ecran-vitesse');
['rapide', 'lente'].forEach((vitesse) => {
    elt(`btn-${vitesse}`).onclick = () => {
        choix = tarifs[vitesse];
        elt('prix-kwh').innerText = `${euros(choix.prix)} le kWh`;
        showScreen('ecran-choix');
    };
});

elt('btn-choix-montant').onclick = () => showScreen('ecran-montant');
elt('btn-choix-charge').onclick = () => showScreen('ecran-pourcentage');
elt('slider-pourcentage').oninput = ({ target }) => { elt('display-pourcentage').value = target.value; };

elt('btn-valider-montant').onclick = () => payer(Number(elt('input-montant').value) / choix.prix);
elt('btn-valider-pourcentage').onclick = () => payer((BATTERIE_KWH * elt('slider-pourcentage').value) / 100);

function payer(kwh) {
    if (!(kwh > 0)) return;
    sessionStorage.setItem(CLE_CHARGE, Math.min(kwh, (BATTERIE_KWH * (100 - batterie)) / 100));
    window.location.href = `paiement.php?type=electricite&id=${choix.id}`;
}

function charger({ prix, rapide, maximum }, demande) {
    const cible = Math.min(demande, maximum);
    const kwhParMinute = PUISSANCE[rapide ? 'rapide' : 'lente'] / 60;
    let livres = 0, minutes = 0;

    const afficher = () => {
        elt('info-prix').innerText = euros(livres * prix);
        elt('info-temps').innerText = `${Math.ceil((cible - livres) / kwhParMinute)} min`;
        elt('info-qte-rest').innerText = `${(cible - livres).toFixed(2)} kWh`;
    };
    const arreter = async () => {
        clearInterval(minuterie);
        elt('btn-arreter-charge').disabled = true;
        try {
            recu = await faire('automate', 'terminer', { quantite: Math.max(0.01, Number(livres.toFixed(2))) });
        } catch {
            showScreen('ecran-panne');
            return;
        }
        sessionStorage.removeItem(CLE_CHARGE);
        elt('fin-prix').innerText = euros(recu.montant);
        elt('fin-temps').innerText = `${Math.ceil(minutes)} min`;
        showScreen('ecran-fin');
    };
    const minuterie = setInterval(() => {
        minutes += MINUTES_PAR_SECONDE / 5;
        livres = Math.min(cible, livres + (kwhParMinute * MINUTES_PAR_SECONDE) / 5);
        afficher();
        if (livres === cible) arreter();
    }, 200);

    elt('btn-arreter-charge').onclick = arreter;
    afficher();
    showScreen('ecran-en-charge');
}

elt('btn-payer').onclick = () => {
    showScreen('');
    proposerRecu(elt('view-m5-elec'));
};

window.lancerImpressionElec = function() {
    showScreen('');
    imprimerRecu(recu, 'kWh', elt('modal-erreur-print-elec'));
};
