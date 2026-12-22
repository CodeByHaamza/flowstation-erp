/* Les prix de tout ce que la station vend, et le stock de la boutique. */

let articles = [];
let choisi = null;  // L'article dont le prix change

document.addEventListener('DOMContentLoaded', chargerArticles);

async function chargerArticles() {
    try {
        ({ articles } = await lire('tarifs', 'articles'));
        filterTarifs();
    } catch (erreur) {
        annoncer(erreur.message, false);
    }
}

window.filterTarifs = function() {
    const recherche = elt('search-tarif').value.toLowerCase();
    elt('list-items').replaceChildren(...articles.filter((article) => article.nom.toLowerCase().includes(recherche)).map((article) => {
        const { nom, emoji, prix, stock } = article;
        const couleur = stock <= 5 ? '#e74c3c' : stock <= 15 ? '#f39c12' : '#2ecc71';
        const ligne = document.createElement('div');
        ligne.className = 'item-row';
        ligne.innerHTML = `
            <span class="item-icon">${echapper(emoji)}</span>
            <span class="item-name">${echapper(nom)}</span>
            ${stock === null ? '<span></span>' : `<span class="item-stock" style="background:${couleur};">qté : ${stock}</span>`}
            <span class="item-price">${euros(prix)}</span>
            <button class="btn-edit">Modifier</button>`;
        ligne.querySelector('button').onclick = () => modifier(article);
        return ligne;
    }));
};

window.closeModals = () => document.querySelectorAll('.modal-overlay').forEach((modal) => modal.classList.add('hidden'));

function annoncer(message, reussi = true) {
    closeModals();
    elt(reussi ? 'success-msg' : 'error-msg').innerText = message;
    ouvrir(reussi ? 'modal-success' : 'modal-error');
}

/** Enregistre, annonce le résultat, et prévient la caisse et les pompes que le catalogue a changé. */
async function enregistrer(action, valeurs, message) {
    try {
        await faire('tarifs', action, valeurs);
        annoncer(message);
        chargerArticles();
        diffuser('catalogue_modifie');
    } catch (erreur) {
        annoncer(erreur.message, false);
    }
}

function modifier(article) {
    choisi = article;
    elt('edit-name').innerText = article.nom;
    elt('edit-old-price').innerText = euros(article.prix);
    elt('edit-new-price').value = article.prix;
    elt('edit-min-livrable').value = article.minimum;
    elt('edit-stock').innerText = `${article.stock} unités`;
    elt('row-min-livrable').style.display = article.minimum === null ? 'none' : '';
    elt('row-stock').style.display = article.stock === null ? 'none' : '';
    ouvrir('modal-edit');
}

window.savePrice = () => ouvrir('modal-confirm-prix');
window.cancelSavePrice = () => fermer('modal-confirm-prix');
window.confirmSavePrice = () => enregistrer('prix', {
    type: choisi.type,
    id: choisi.id,
    prix: elt('edit-new-price').value,
    ...(choisi.minimum !== null && { minimum: elt('edit-min-livrable').value }),
}, 'Prix modifié.');

window.openModalAdd = function() {
    ['nom', 'prix', 'code', 'emoji'].forEach((champ) => { elt(`add-${champ}`).value = ''; });
    ouvrir('modal-add');
};

window.saveProduct = function() {
    const [nom, prix, code, emoji] = ['nom', 'prix', 'code', 'emoji'].map((champ) => elt(`add-${champ}`).value.trim());
    if (emoji && !/\p{Extended_Pictographic}/u.test(emoji)) annoncer('Le champ Emoji doit contenir un emoji.', false);
    else enregistrer('produit', { nom, prix, code, emoji }, 'Produit ajouté.');
};
