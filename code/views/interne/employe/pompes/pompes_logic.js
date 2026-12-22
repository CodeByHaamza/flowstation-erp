/*
 * Les quatorze bornes de la station et le niveau des cuves.
 *
 * Aux bornes 3 et 4, le client se sert puis passe en caisse : le carburant sort de la cuve tout de suite, et la borne
 * garde son plein jusqu'au paiement. Les autres encaissent elles-mêmes.
 */

const CLE_BORNES = 'etat_bornes';
const DUREE_PLEIN = 10; // En secondes, pour la démonstration

const bornes = Array.from({ length: 14 }, (_, i) => {
    const id = i + 1;
    return {
        id,
        nom: `Borne n°${id}`,
        type: id <= 4 ? 'carburant' : 'electricite',
        genre: id <= 2 ? 'Carburant (Borne)' : id <= 4 ? 'Carburant (Caisse)' : id <= 12 ? 'Chargeur Rapide' : 'Chargeur Lent',
        en_caisse: id === 3 || id === 4,
        active: true,
        plein: null,    // Ce qui attend d'être payé : { id, nom, quantite, montant, envoye }
        service: null,  // Le client en train de se servir : { energie, cible, avancement, minuterie }
    };
});

let choisie = bornes[0];
let enPanne = null;
let energies = [];

ecouter({
    pompe_payee: ({ pompe }) => changer(pompe, (borne) => { borne.plein = null; }),
    pompe_rendue: ({ pompe }) => changer(pompe, (borne) => { if (borne.plein) borne.plein.envoye = false; }),
    ventes_modifiees: chargerCuves,
    catalogue_modifie: chargerEnergies,
});

document.addEventListener('DOMContentLoaded', () => {
    try {
        Object.entries(JSON.parse(localStorage.getItem(CLE_BORNES)) ?? {}).forEach(([id, etat]) => Object.assign(bornes[id - 1], etat));
    } catch {
        localStorage.removeItem(CLE_BORNES);
    }
    chargerCuves();
    chargerEnergies();
    afficher();
});

function changer(id, modification) {
    modification(bornes[id - 1]);
    localStorage.setItem(CLE_BORNES, JSON.stringify(Object.fromEntries(bornes.map(({ id: n, active, plein }) => [n, { active, plein }]))));
    afficher();
}

function chargerEnergies() {
    lire('catalogue', 'energies').then((reponse) => { energies = reponse.energies; });
}

function chargerCuves() {
    lire('catalogue', 'cuves').then(({ cuves }) => {
        elt('gauges-container').innerHTML = cuves.map(({ nom, stock, stock_max: maximum }) => {
            const niveau = Math.round((stock / maximum) * 100);
            const couleur = niveau < 20 ? '#e74c3c' : niveau < 50 ? '#f39c12' : '#2ecc71';
            return `<div class="gauge-item"><div class="gauge-title">${echapper(nom)}</div><div class="gauge-bar-bg"><div class="gauge-fill" style="width:${niveau}%; background-color:${couleur};"></div><div class="gauge-text">${niveau}%</div></div></div>`;
        }).join('');
    });
}

/* ------------------------------------------------------------------ affichage */

function etat({ plein, service }) {
    const etiquette = (couleur, icone, texte) => `<span style="color:${couleur}; font-weight:bold;"><i class="fas ${icone}"></i> ${texte}</span>`;
    if (plein) return plein.envoye ? etiquette('#e67e22', 'fa-cash-register', 'En caisse') : etiquette('#f39c12', 'fa-hourglass-half', 'À encaisser');
    if (service) return service.avancement < 1 ? etiquette('#f39c12', 'fa-spinner fa-spin', 'En cours') : etiquette('#27ae60', 'fa-check', 'Terminé');
    return 'Libre';
}

function afficher() {
    elt('pump-list-container').replaceChildren(...bornes.map((borne) => {
        const carte = document.createElement('div');
        carte.className = `pump-card ${borne === choisie ? 'selected' : ''}`;
        carte.innerHTML = `
            <div class="corner-status"><i class="fas ${borne.active ? 'fa-power-off status-on' : 'fa-times status-off'}"></i></div>
            <div class="pump-title">${borne.nom}</div>
            <div class="pump-subtitle">${borne.genre}</div>
            <div style="font-size: 0.85em; margin-top: 5px;">${etat(borne)}</div>`;
        carte.onclick = () => { choisie = borne; afficher(); };
        return carte;
    }));
    afficherDetail();
}

function afficherDetail() {
    const { nom, genre, type, active, plein, service } = choisie;
    elt('detail-titre').innerText = `${nom} (${genre})`;
    elt('btn-toggle-etat').innerText = active ? 'Désactiver la borne' : 'Activer la borne';
    elt('btn-toggle-etat').className = `btn-action-unique ${active ? 'btn-desactiver' : 'btn-activer'}`;
    elt('btn-envoyer-caisse').style.display = plein && !plein.envoye ? 'block' : 'none';
    elt('box-elec').classList.toggle('disabled-box', type !== 'electricite');
    elt('box-carb').classList.toggle('disabled-box', type !== 'carburant');

    const energie = service?.energie ?? energies.find((e) => e.type === 'carburant' && e.id === plein?.id);
    const cible = service?.cible ?? plein?.quantite;
    const servi = service ? cible * service.avancement : cible;
    const ecrire = (valeurs) => Object.entries(valeurs).forEach(([id, valeur]) => { elt(id).innerText = energie ? valeur() : '--'; });
    if (type === 'electricite') {
        ecrire({
            'e-prix': () => `${energie.prix.toFixed(2)} €/kWh`,
            'e-temps': () => `${Math.ceil(DUREE_PLEIN * (1 - service.avancement))} sec`,
            'e-qtedem': () => `${cible} kWh`,
            'e-qterest': () => `${(cible - servi).toFixed(1)} kWh`,
            'e-total': () => euros(servi * energie.prix),
        });
    } else {
        ecrire({
            'c-type': () => energie.nom,
            'c-prix': () => `${energie.prix.toFixed(2)} €/L`,
            'c-min-livrable': () => `${energie.minimum} L`,
            'c-qte': () => `${servi.toFixed(1)} L`,
            'c-total': () => euros(plein?.montant ?? servi * energie.prix),
        });
    }
}

/* ------------------------------------------------------------------ actions */

window.envoyerEnCaisse = function() {
    const { id: pompe, plein: { id, nom, quantite, montant } } = choisie;
    changer(pompe, (borne) => { borne.plein.envoye = true; });
    diffuser('plein_en_caisse', { plein: { pompe, id, nom, quantite, montant } });
};

window.toggleEtatPompe = function() {
    if (choisie.active) ouvrir('modal-confirm-eteindre');
    else changer(choisie.id, (borne) => { borne.active = true; });
};

window.confirmEteindreBorne = function() {
    fermer('modal-confirm-eteindre');
    eteindre(choisie);
};

window.cancelEteindreBorne = () => fermer('modal-confirm-eteindre');

/** Le client qui se servait s'en va. Un plein déjà servi reste à payer. */
function eteindre(borne) {
    clearInterval(borne.service?.minuterie);
    changer(borne.id, () => Object.assign(borne, { active: false, service: null }));
}

window.simulerPanne = function() {
    const actives = bornes.filter((borne) => borne.active);
    if (!actives.length) {
        alert('Toutes les bornes sont déjà éteintes.');
        return;
    }
    enPanne = actives[Math.floor(Math.random() * actives.length)];
    eteindre(enPanne);
    elt('nom-panne').innerText = enPanne.nom;
    ouvrir('modal-panne');
};

window.closeModals = () => fermer('modal-panne');
window.voirDetailsPanne = function() {
    closeModals();
    choisie = enPanne;
    afficher();
};

window.simulerClient = function() {
    const borne = choisie;
    if (!borne.active) return alert('Cette borne est éteinte.');
    if (borne.service || borne.plein) return alert('Cette borne est déjà occupée.');

    const possibles = energies.filter((e) => e.type === borne.type && e.disponible
        && (e.type === 'carburant' || e.nom.includes('rapide') === borne.genre.includes('Rapide')));
    if (!possibles.length) return alert('Aucune énergie disponible à cette borne.');

    borne.service = {
        energie: possibles[Math.floor(Math.random() * possibles.length)],
        cible: Number((Math.random() * 30 + 10).toFixed(1)),
        avancement: 0,
        minuterie: setInterval(() => {
            borne.service.avancement = Math.min(1, borne.service.avancement + 0.2 / DUREE_PLEIN);
            if (borne.service.avancement === 1) {
                clearInterval(borne.service.minuterie);
                finDuService(borne);
            }
            if (borne === choisie) afficherDetail();
        }, 200),
    };
    afficher();
};

async function finDuService(borne) {
    const { energie, cible: quantite } = borne.service;
    afficher();
    try {
        if (borne.en_caisse) {
            await faire('ventes', 'tirer', { id: energie.id, quantite });
            const montant = enCentimes(quantite * energie.prix) / 100;
            changer(borne.id, () => { borne.plein = { id: energie.id, nom: energie.nom, quantite, montant, envoye: false }; });
            chargerCuves();
        } else {
            await faire('ventes', 'borne', { type: energie.type, id: energie.id, quantite, borne: borne.id });
            diffuser('ventes_modifiees');
        }
    } catch (erreur) {
        alert(`${borne.nom} : ${erreur.message}`);
    }
    setTimeout(() => { borne.service = null; afficher(); }, borne.en_caisse ? 0 : 3000);
}
