/* Les ventes du jour, avec leurs filtres. */

const FILTRES = {
    'f-heure-min': 'heure_min', 'f-heure-max': 'heure_max', 'f-montant-min': 'montant_min', 'f-montant-max': 'montant_max',
    'f-type': 'type_paiement', 'f-caisse': 'num_caisse', 'f-pompe': 'num_pompe',
};

ecouter({ ventes_modifiees: chargerVentes });
document.addEventListener('DOMContentLoaded', chargerVentes);

function origine({ num_caisse: caisse, num_pompe: pompe }) {
    return ` - ${[caisse && `Caisse n°${caisse}`, pompe && `Borne n°${pompe}`].filter(Boolean).join(' / ')}`;
}

async function chargerVentes() {
    const filtres = Object.entries(FILTRES).map(([id, nom]) => [nom, elt(id).value]).filter(([, valeur]) => valeur !== '');
    const liste = elt('trans-list');
    try {
        const { ventes } = await lire('ventes', 'jour', Object.fromEntries(filtres));
        liste.replaceChildren(...ventes.map((vente) => carteVente(vente, origine(vente), `
            <div class="action-zone">${vente.statut === 'validee'
                ? '<span style="font-size:12px; color:#27ae60; font-weight:bold;"><i class="fas fa-check"></i> Validée par le gérant</span>'
                : '<span style="font-size:12px; color:#e67e22; font-style:italic; font-weight:bold;"><i class="fas fa-hourglass-half"></i> En attente de relevé</span>'}</div>`)));
        if (!ventes.length) {
            liste.innerHTML = '<div style="text-align:center; padding:20px; color:#7f8c8d; font-style:italic;">Aucune vente trouvée.</div>';
        }
    } catch (erreur) {
        liste.textContent = erreur.message;
    }
}

window.openFilters = () => ouvrir('modal-filters');
window.closeFilters = () => fermer('modal-filters');
window.applyFilters = function() {
    closeFilters();
    chargerVentes();
};
