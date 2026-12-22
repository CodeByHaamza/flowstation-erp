/* Les commandes de réapprovisionnement : les filtrer, en ouvrir une, en créer une, avec ou sans récurrence. */

const ETATS = {
    actif: { nom: 'Actif', couleur: '#27ae60' },
    inactif: { nom: 'Inactif', couleur: '#c0392b' },
    a_venir: { nom: 'À venir', couleur: '#f39c12' },
    termine: { nom: 'Livré ✓', couleur: '#2980b9' },
};

let commandes = [];
let catalogue = [];          // Tout ce qui se commande : { type, id, nom, emoji }
let selection = new Map();   // Les articles de la nouvelle commande, avec leur quantité
let ouverte = null;          // Le numéro de la commande affichée

document.addEventListener('DOMContentLoaded', () => {
    chargerCommandes();
    lire('tarifs', 'articles').then(({ articles }) => { catalogue = articles.filter((article) => article.type !== 'electricite'); });
});

/* ------------------------------------------------------------------ liste */

async function chargerCommandes() {
    try {
        commandes = (await lire('livraisons', 'liste')).livraisons;
        applyFilters();
    } catch (erreur) {
        annoncer(erreur.message, false);
    }
}

window.applyFilters = function() {
    const [etat, debut, fin, article] = ['etat', 'date-from', 'date-to', 'produit'].map((nom) => elt(`filter-${nom}`).value);
    elt('list-tbody').replaceChildren(...commandes.filter((c) =>
        (!etat || c.etat === etat)
        && (!debut || (c.date && c.date >= debut))
        && (!fin || (c.date && c.date <= fin))
        && (c.contenu ?? '').toLowerCase().includes(article.toLowerCase())
    ).map((c) => {
        const ligne = document.createElement('tr');
        ligne.classList.toggle('selected-row', c.rea_id === ouverte);
        ligne.title = c.contenu ?? '';
        ligne.innerHTML = `
            <td>${c.intervalle_jours > 0 ? '⏱️ ' : ''}Réappro #${c.rea_id}</td>
            <td style="color:${ETATS[c.etat].couleur}; font-weight:bold;">${ETATS[c.etat].nom}</td>
            <td>${enDate(c.date) || '--/--/----'}</td>`;
        ligne.onclick = () => ouvrirCommande(c.rea_id);
        return ligne;
    }));
};

window.resetFilters = function() {
    ['etat', 'date-from', 'date-to', 'produit'].forEach((nom) => { elt(`filter-${nom}`).value = ''; });
    applyFilters();
};

/* ------------------------------------------------------------------ une commande */

async function ouvrirCommande(id) {
    const { livraison, articles } = await lire('livraisons', 'detail', { id });
    const livree = livraison.etat === 'termine';
    ouverte = id;
    elt('detail-title').innerText = `Réappro #${id}`;
    elt('detail-date-input').value = livraison.date ?? '';
    elt('detail-interval-input').value = livraison.intervalle_jours ?? '';
    elt('detail-items-list').innerHTML = articles.map((article) => `
        <div class="detail-item">
            <span>${echapper(article.nom)}</span>
            <div style="display:flex; align-items:center; gap:5px;">
                <span style="color:#7f8c8d; font-size:0.8em;">${article.type === 'carburant' ? 'litres' : 'qté'}</span>
                <input type="number" class="d-qte" data-id="${echapper(article.id)}" data-type="${article.type}" value="${Number(article.quantite)}" min="0">
            </div>
        </div>`).join('');
    elt('pane-detail').querySelectorAll('input').forEach((champ) => { champ.disabled = livree; });
    elt('btn-annuler').style.display = livree || livraison.etat === 'inactif' ? 'none' : 'block';
    elt('btn-valider-detail').style.display = livree ? 'none' : 'inline-block';
    montrerVue('pane-detail');
    applyFilters();
}

/** Envoie la demande, puis montre son effet. Rend vrai si le serveur l'a acceptée. */
async function envoyer(action, valeurs, message) {
    closeModals();
    try {
        await faire('livraisons', action, valeurs);
    } catch (erreur) {
        annoncer(erreur.message, false);
        return false;
    }
    annoncer(message);
    await chargerCommandes();
    return true;
}

window.saveDetails = async function() {
    const articles = [...document.querySelectorAll('.d-qte')].map(({ dataset, value }) => ({ type: dataset.type, id: dataset.id, quantite: value }));
    const valeurs = { id: ouverte, articles, ...dates('detail-date-input', 'detail-interval-input') };
    if (await envoyer('modifier', valeurs, 'Commande modifiée.')) ouvrirCommande(ouverte);
};

window.askCancelReappro = () => ouvrir('modal-confirm-cancel-rea');
window.closeCancelReapproModal = () => fermer('modal-confirm-cancel-rea');
window.confirmCancelReappro = async function() {
    if (await envoyer('annuler', { id: ouverte }, 'Commande désactivée.')) ouvrirCommande(ouverte);
};

/* ------------------------------------------------------------------ création */

window.openCreateView = function() {
    ouverte = null;
    selection.clear();
    elt('search-product').value = '';
    filterProducts();
    afficherSelection();
    applyFilters();
    montrerVue('pane-create');
};

window.filterProducts = function() {
    const recherche = elt('search-product').value.toLowerCase();
    elt('create-all-products').replaceChildren(...catalogue.filter(({ nom }) => nom.toLowerCase().includes(recherche)).map((article) => {
        const ligne = document.createElement('label');
        ligne.className = 'prod-item-small';
        ligne.innerHTML = `<span>${echapper(article.emoji)} ${echapper(article.nom)}</span><input type="checkbox" ${selection.has(article) ? 'checked' : ''}>`;
        ligne.querySelector('input').onchange = ({ target }) => {
            if (target.checked) selection.set(article, article.type === 'carburant' ? 1000 : 50);
            else selection.delete(article);
            afficherSelection();
        };
        return ligne;
    }));
};

function afficherSelection() {
    elt('create-selected-products').replaceChildren(...[...selection].map(([article, quantite]) => {
        const ligne = document.createElement('div');
        ligne.className = 'prod-item-small';
        ligne.innerHTML = `<span>${echapper(article.nom)}</span><input type="number" value="${quantite}" min="1" style="width:60px; text-align:center; padding:2px;">`;
        ligne.querySelector('input').onchange = ({ target }) => selection.set(article, target.value);
        return ligne;
    }));
    if (!selection.size) {
        elt('create-selected-products').innerHTML = '<div class="empty-msg">Cochez des produits.</div>';
    }
}

function dates(champDate, champIntervalle) {
    const date = elt(champDate).value, intervalle = elt(champIntervalle).value;
    return { ...(date && { date }), ...(date && intervalle && { intervalle }) };
}

async function creer(programme) {
    const articles = [...selection].map(([{ type, id }, quantite]) => ({ type, id, quantite }));
    if (await envoyer('creer', { articles, ...programme }, 'Commande créée.')) montrerVue('pane-placeholder');
}

window.saveNewReappro = () => creer({});

window.openDateModal = function() {
    elt('input-date-program').value = '';
    elt('input-date-program').min = aujourdhui();
    elt('input-interval-program').value = '';
    ouvrir('modal-date');
};

window.confirmDate = function() {
    if (elt('input-date-program').value) creer(dates('input-date-program', 'input-interval-program'));
    else elt('input-date-program').focus();
};

/* ------------------------------------------------------------------ fenêtres */

window.closeModals = () => document.querySelectorAll('.modal-overlay').forEach((modal) => modal.classList.add('hidden'));

function annoncer(message, reussi = true) {
    elt('modal-content').innerText = `${reussi ? '✔' : '⚠️'} ${message}`;
    elt('modal-content').classList.toggle('error-text', !reussi);
    ouvrir('modal-msg');
}
