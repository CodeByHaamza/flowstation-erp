/* Écrire à la direction régionale, avec des pièces jointes. Seules les pièces cochées partent. */

let pieces = [];  // { fichier, choisie }

elt('btn-import').onclick = () => elt('file-input').click();
elt('file-input').onchange = ({ target }) => {
    pieces.push(...[...target.files].map((fichier) => ({ fichier, choisie: true })));
    target.value = ''; // Le même fichier peut être choisi de nouveau
    afficherPieces();
};

function afficherPieces() {
    elt('file-list-container').replaceChildren(...pieces.map((piece) => {
        const div = document.createElement('label');
        div.className = 'file-item';
        div.innerHTML = `<span>${echapper(piece.fichier.name)}</span><input type="checkbox" ${piece.choisie ? 'checked' : ''}>`;
        div.querySelector('input').onchange = ({ target }) => { piece.choisie = target.checked; };
        return div;
    }));
    if (!pieces.length) {
        elt('file-list-container').innerHTML = '<div style="text-align:center; padding:20px; color:#7f8c8d;">Aucun document importé.</div>';
    }
}

window.sendMail = async function(destinataire) {
    const courriel = new FormData();
    courriel.append('destinataire', destinataire);
    courriel.append('sujet', elt('mail-subject').value);
    courriel.append('message', elt('mail-message').value);
    pieces.filter((piece) => piece.choisie).forEach(({ fichier }) => courriel.append('pieces[]', fichier));
    notifier('Envoi en cours...');
    try {
        await faire('courriels', 'envoyer', courriel);
        notifier('Message envoyé.');
        elt('mail-subject').value = '';
        elt('mail-message').value = '';
        pieces = [];
        afficherPieces();
        diffuser('courriels_modifies');
    } catch (erreur) {
        notifier(erreur.message, false);
    }
};
