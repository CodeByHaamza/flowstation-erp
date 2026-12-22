/* Les fiches d'incident : modifiables tant qu'elles sont en attente, figées une fois archivées. */

const CHAMPS = ['date', 'heure', 'type', 'detail', 'solution'];

let incidents = [];
let ouverte = null;  // La fiche affichée, ou null pour une création

const formulaire = elt('form-incident');

async function chargerIncidents() {
    try {
        ({ incidents } = await lire('incidents', 'liste'));
        afficherListe();
    } catch (erreur) {
        notifier(erreur.message, false);
    }
}

function afficherListe() {
    elt('incidents-tbody').replaceChildren(...incidents.map((fiche) => {
        const archivee = fiche.statut === 'archivee';
        const ligne = document.createElement('tr');
        ligne.classList.toggle('selected-row', fiche.fich_id === ouverte?.fich_id);
        ligne.innerHTML = `
            <td><i class="far fa-calendar-alt" style="color:#7f8c8d;"></i> ${enDate(fiche.date)}<br><small style="color:#95a5a6;"><i class="far fa-clock"></i> ${fiche.heure.slice(0, 5)}</small></td>
            <td><span class="badge-type">${echapper(fiche.type)}</span></td>
            <td><span class="${archivee ? 'badge-status-archived' : 'badge-status-pending'}"><i class="fas ${archivee ? 'fa-check-circle' : 'fa-clock'}"></i> ${archivee ? 'Archivée' : 'En attente'}</span></td>`;
        ligne.onclick = () => ouvrirFiche(fiche);
        return ligne;
    }));
    if (!incidents.length) {
        elt('incidents-tbody').innerHTML = '<tr><td colspan="3" style="text-align:center; padding:30px; color:#7f8c8d; font-style:italic;">Aucun incident enregistré.</td></tr>';
    }
}

/** Sans fiche, le formulaire sert à en créer une. */
function ouvrirFiche(fiche = null) {
    ouverte = fiche;
    const archivee = fiche?.statut === 'archivee';
    const valeurs = fiche ?? { date: aujourdhui(), heure: new Date().toTimeString().slice(0, 5), type: '', detail: '', solution: '' };
    CHAMPS.forEach((champ) => {
        elt(`inc-${champ}`).value = valeurs[champ];
        elt(`inc-${champ}`).disabled = archivee;
    });
    elt('pane-title').innerHTML = fiche ? '<i class="fas fa-info-circle"></i> Détails de l\'incident' : '<i class="fas fa-plus-circle"></i> Créer un incident';
    elt('action-buttons').innerHTML = archivee
        ? '<p style="color:#27ae60; font-weight:bold; width:100%; text-align:right;"><i class="fas fa-lock"></i> Fiche archivée</p>'
        : `<button type="button" id="btn-secondaire" class="btn ${fiche ? 'btn-warning' : 'btn-secondary'}">${fiche ? '<i class="fas fa-archive"></i> Archiver' : 'Annuler'}</button>
           <button type="submit" class="btn btn-success"><i class="fas fa-save"></i> Enregistrer</button>`;
    elt('btn-secondaire')?.addEventListener('click', () => (fiche ? confirmerArchivage(true) : montrerVue('pane-placeholder')));
    confirmerArchivage(false);
    montrerVue('pane-form');
    afficherListe();
}

function confirmerArchivage(demande) {
    elt('inline-confirm-archive').classList.toggle('hidden', !demande);
    elt('action-buttons').classList.toggle('hidden', demande);
}

async function envoyer(action, valeurs, message) {
    try {
        await faire('incidents', action, valeurs);
        notifier(message);
        ouverte = null;
        montrerVue('pane-placeholder');
        chargerIncidents();
    } catch (erreur) {
        notifier(erreur.message, false);
    }
}

formulaire.addEventListener('submit', (evenement) => {
    evenement.preventDefault();
    const valeurs = Object.fromEntries(CHAMPS.map((champ) => [champ, elt(`inc-${champ}`).value]));
    if (ouverte) envoyer('modifier', { id: ouverte.fich_id, ...valeurs }, 'Fiche mise à jour.');
    else envoyer('creer', valeurs, 'Fiche créée.');
});

elt('btn-creer-incident').onclick = () => ouvrirFiche();
elt('btn-cancel-archive').onclick = () => confirmerArchivage(false);
elt('btn-confirm-archive').onclick = () => envoyer('archiver', { id: ouverte.fich_id }, 'Fiche archivée.');

chargerIncidents();
