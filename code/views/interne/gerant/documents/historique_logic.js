/* Les messages échangés avec la direction régionale. */

ecouter({ courriels_modifies: chargerCourriels });
document.addEventListener('DOMContentLoaded', chargerCourriels);

async function chargerCourriels() {
    const { courriels } = await lire('courriels', 'liste');
    afficherListe('sent-list', courriels.filter((c) => c.sens === 'envoye'), 'Aucun document envoyé.');
    afficherListe('received-list', courriels.filter((c) => c.sens === 'recu'), 'Aucun document reçu.');
}

function afficherListe(id, courriels, vide) {
    elt(id).replaceChildren(...courriels.map((courriel) => {
        const div = document.createElement('div');
        div.className = 'file-item';
        div.innerHTML = `<span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${echapper(courriel.sujet)}</span><span style="color:#555;">${enDate(courriel.date)}</span>`;
        div.onclick = () => ouvrirCourriel(courriel);
        return div;
    }));
    if (!courriels.length) {
        elt(id).innerHTML = `<div style="padding:10px; color:#7f8c8d; font-size:13px;">${vide}</div>`;
    }
}

function ouvrirCourriel({ sens, destinataire, sujet, message, date, pieces = [] }) {
    const correspondant = sens === 'recu' ? 'De : Direction Régionale' : destinataire.startsWith('assistant') ? 'À : Assistant DR' : 'À : Direction Régionale';
    elt('empty-pane').style.display = 'none';
    elt('read-pane').style.display = 'flex';
    elt('read-title').innerHTML = `
        <div style="font-size:15px; color:#2980b9;">${correspondant}</div>
        <div style="font-size:13px; color:#555; font-weight:normal; margin-top:5px;"><strong>Sujet :</strong> ${echapper(sujet)}</div>`;
    elt('read-date').textContent = `Date : ${enDate(date)}`;
    elt('read-message').textContent = message;
    elt('read-attachments-zone').style.display = pieces.length ? 'block' : 'none';
    elt('read-attachments').innerHTML = pieces.map((piece) => `
        <a href="${RACINE}api/courriels.php?action=piece&id=${piece.pie_id}" class="attachment-link"><i class="fas fa-file-download"></i> ${echapper(piece.nom)}</a>`).join('');
}
