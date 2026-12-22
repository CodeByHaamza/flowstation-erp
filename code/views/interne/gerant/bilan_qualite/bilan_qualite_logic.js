/* Les bilans qualité : un brouillon se reprend, un bilan envoyé ne bouge plus. */

const CHAMPS = ['date', 'nom_g', 'nom_dr', 'contenu'];
const GERANT = elt('nom_g').value;

let bilans = [];
let ouvert = null;  // Le bilan affiché, ou null pour un nouveau

async function chargerBilans() {
    try {
        ({ bilans } = await lire('bilans', 'liste'));
        afficherListe();
    } catch (erreur) {
        elt('bilan-list').textContent = erreur.message;
    }
}

function afficherListe() {
    elt('bilan-list').replaceChildren(...bilans.map((bilan) => {
        const envoye = bilan.statut === 'envoye';
        const div = document.createElement('div');
        div.className = `bilan-item ${bilan.bil_id === ouvert?.bil_id ? 'active' : ''}`;
        div.innerHTML = `
            <div class="bilan-item-title"><i class="fas fa-user-tie"></i> DR : ${echapper(bilan.nom_dr || 'Non défini')}</div>
            <div class="bilan-item-date"><i class="far fa-calendar-alt"></i> ${enDate(bilan.date)}</div>
            <span class="badge ${envoye ? 'badge-status-archived' : 'badge-status-pending'}"><i class="fas ${envoye ? 'fa-check' : 'fa-edit'}"></i> ${envoye ? 'Envoyé' : 'Brouillon'}</span>`;
        div.onclick = () => ouvrirBilan(bilan);
        return div;
    }));
    if (!bilans.length) {
        elt('bilan-list').innerHTML = '<div style="padding:20px; color:#7f8c8d; text-align:center;">Aucun bilan.</div>';
    }
}

function ouvrirBilan(bilan = null) {
    ouvert = bilan;
    const envoye = bilan?.statut === 'envoye';
    const valeurs = bilan ?? { date: aujourdhui(), nom_g: GERANT, nom_dr: '', contenu: '' };
    CHAMPS.forEach((champ) => {
        elt(champ).value = valeurs[champ];
        elt(champ).disabled = envoye;
    });
    elt('form-title').innerHTML = !bilan ? '<i class="fas fa-plus-circle"></i> Créer un bilan'
        : envoye ? '<i class="fas fa-lock"></i> Bilan envoyé' : '<i class="fas fa-edit"></i> Reprendre un brouillon';
    elt('form-status-badge').className = `badge ${envoye ? 'badge-status-archived' : 'badge-status-pending'}`;
    elt('form-status-badge').innerText = !bilan ? 'Nouveau' : envoye ? 'Envoyé' : 'Brouillon';
    elt('form-actions').classList.toggle('hidden', envoye);
    fermer('empty-state');
    ouvrir('bilan-form');
    afficherListe();
}

function lireFormulaire() {
    return { ...(ouvert && { id: ouvert.bil_id }), ...Object.fromEntries(CHAMPS.map((champ) => [champ, elt(champ).value])) };
}

elt('btn-new').onclick = () => ouvrirBilan();

elt('btn-save-draft').onclick = async () => {
    try {
        const { id } = await faire('bilans', 'brouillon', lireFormulaire());
        notifier('Brouillon enregistré.');
        await chargerBilans();
        ouvrirBilan(bilans.find((bilan) => bilan.bil_id === id));
    } catch (erreur) {
        notifier(erreur.message, false);
    }
};

elt('bilan-form').addEventListener('submit', async (evenement) => {
    evenement.preventDefault();
    try {
        await faire('bilans', 'envoyer', lireFormulaire());
        notifier('Bilan envoyé.');
        ouvert = null;
        fermer('bilan-form');
        ouvrir('empty-state');
        chargerBilans();
    } catch (erreur) {
        notifier(erreur.message, false);
    }
});

chargerBilans();
