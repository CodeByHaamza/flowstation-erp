/* Les relevés : un par journée. Le gérant regarde le détail, puis valide la journée. */

let releves = [];
let aValider = null;

ecouter({ ventes_modifiees: chargerReleves });
document.addEventListener('DOMContentLoaded', chargerReleves);

async function chargerReleves() {
    const liste = elt('releves-list');
    try {
        ({ releves } = await lire('ventes', 'releves'));
        liste.replaceChildren(...releves.map(carteReleve));
        if (!releves.length) {
            liste.innerHTML = '<div class="empty-msg"><i class="fas fa-info-circle"></i> Aucune vente à relever.</div>';
        }
    } catch (erreur) {
        liste.innerHTML = `<div class="empty-msg" style="color:#e74c3c;">${echapper(erreur.message)}</div>`;
    }
}

function carteReleve(releve) {
    const attente = releve.statut === 'attente';
    const carte = document.createElement('div');
    carte.className = `releve-card ${attente ? 'pending' : 'validated'}`;
    carte.onclick = () => montrerDetail(releve);
    carte.innerHTML = `
        <div class="card-header">
            <h3>Relevé du ${enDate(releve.date)}</h3>
            <span class="badge ${attente ? 'pending' : 'validated'}"><i class="fas ${attente ? 'fa-hourglass-half' : 'fa-check-circle'}"></i> ${attente ? 'À valider' : 'Validé'}</span>
        </div>
        <div class="card-body">
            <div class="summary-box">
                <div class="sum-item">
                    <i class="fas fa-receipt" style="color:#3498db; font-size:1.5em;"></i>
                    <div><p class="sum-title">Ventes</p><p class="sum-val">${releve.ventes.length}</p></div>
                </div>
                <div class="sum-item">
                    <i class="fas fa-coins" style="color:#f1c40f; font-size:1.5em;"></i>
                    <div><p class="sum-title">Chiffre d'affaires</p><p class="sum-val total-eur">${euros(releve.total)}</p></div>
                </div>
            </div>
            <div class="energies-box">
                <h4><i class="fas fa-gas-pump"></i> Détail des énergies</h4>
                <div class="energies-list">${releve.energies.map((e) => `
                    <div class="energy-row">
                        <span class="e-name">${echapper(e.nom)}</span>
                        <span class="e-vol">${e.quantite.toFixed(2)} ${e.unite}</span>
                        <span class="e-prix">${euros(e.montant)}</span>
                    </div>`).join('') || '<div class="energy-row" style="justify-content:center; color:#7f8c8d; font-style:italic;">Aucune énergie délivrée</div>'}
                </div>
            </div>
        </div>
        ${attente ? '<div class="card-footer"><button class="btn-valider"><i class="fas fa-save"></i> Valider la journée</button></div>' : ''}`;
    carte.querySelector('.btn-valider')?.addEventListener('click', (evenement) => {
        evenement.stopPropagation();
        aValider = releve.date;
        elt('confirm-msg').innerHTML = `Valider toutes les ventes du <strong>${enDate(releve.date)}</strong> ?`;
        ouvrir('modal-confirm');
    });
    return carte;
}

function montrerDetail({ date, ventes }) {
    elt('details-title').innerHTML = `<i class="fas fa-list-ul"></i> Détails du ${enDate(date)} <span style="font-size:0.7em; color:#7f8c8d;">(${ventes.length} ventes)</span>`;
    elt('details-list').replaceChildren(...ventes.map((vente) => carteVente(vente)));
    ouvrir('modal-details');
}

window.closeDetails = () => fermer('modal-details');
window.closeConfirm = () => fermer('modal-confirm');
window.closeResult = () => fermer('modal-result');

window.executerValidation = async function() {
    closeConfirm();
    let titre = 'Journée validée', message, couleur = '#28a745';
    try {
        const { validees } = await faire('ventes', 'valider', { date: aValider });
        message = `${validees} vente${validees > 1 ? 's' : ''} du ${enDate(aValider)}.`;
        diffuser('ventes_modifiees');
    } catch (erreur) {
        [titre, message, couleur] = ['Erreur', erreur.message, '#dc3545'];
    }
    elt('result-title').textContent = titre;
    elt('result-title').style.color = couleur;
    elt('result-message').textContent = message;
    ouvrir('modal-result');
};
