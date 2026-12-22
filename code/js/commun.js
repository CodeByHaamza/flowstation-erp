/* Ce que toutes les pages partagent : appeler l'API, parler aux autres modules, écrire un texte sans risque. */

const RACINE = new URL('../', document.currentScript.src).href;

async function appeler(fichier, parametres, options) {
    let reponse, donnees;
    try {
        reponse = await fetch(`${RACINE}api/${fichier}.php${parametres}`, options);
        donnees = await reponse.json();
    } catch {
        throw Object.assign(new Error('Le serveur ne répond pas.'), { motif: 'panne' });
    }
    if (reponse.status === 401) {
        window.top.location.href = `${RACINE}login.php`;
    }
    if (!reponse.ok) {
        throw Object.assign(new Error(donnees.message), { motif: donnees.motif });
    }
    return donnees;
}

/** Lit : lire('catalogue', 'energies'). En cas de refus, l'erreur porte le message à afficher et son motif. */
function lire(fichier, action, valeurs = {}) {
    return appeler(fichier, `?${new URLSearchParams({ action, ...valeurs })}`);
}

/** Modifie : faire('ventes', 'valider', { date }). Un FormData passe tel quel, pour les fichiers. */
function faire(fichier, action, valeurs = {}) {
    if (valeurs instanceof FormData) {
        valeurs.append('action', action);
        return appeler(fichier, '', { method: 'POST', body: valeurs });
    }
    return appeler(fichier, '', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, ...valeurs }),
    });
}

/* Le tableau de bord affiche chaque module dans un cadre. Ils se parlent par messages, entre pages du site seulement. */

function diffuser(action, donnees = {}) {
    const message = { action, ...donnees };
    window.top.postMessage(message, location.origin);
    for (let i = 0; i < window.top.length; i++) {
        window.top[i].postMessage(message, location.origin);
    }
}

function ecouter(actions) {
    window.addEventListener('message', ({ origin, data }) => {
        if (origin === location.origin && data && Object.hasOwn(actions, data.action)) {
            actions[data.action](data);
        }
    });
}

/* ------------------------------------------------------------------ affichage */

const elt = (id) => document.getElementById(id);
const ouvrir = (id) => elt(id).classList.remove('hidden');
const fermer = (id) => elt(id).classList.add('hidden');
const euros = (montant) => `${Number(montant).toFixed(2)} €`;
const enCentimes = (montant) => Math.round(Number(montant) * 100);
const enDate = (iso) => (iso ? iso.slice(0, 10).split('-').reverse().join('/') : '');

/** La date d'aujourd'hui à l'heure locale : toISOString() donnerait celle d'hier juste après minuit. */
const aujourdhui = () => new Date().toLocaleDateString('sv-SE');

/** À appliquer à tout texte venu de la base avant de le mettre dans du HTML. */
function echapper(texte) {
    return String(texte ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

/** Montre une seule vue du panneau de droite. */
function montrerVue(id) {
    document.querySelectorAll('.right-view').forEach((vue) => {
        vue.classList.toggle('active', vue.id === id);
        vue.classList.toggle('hidden', vue.id !== id);
    });
}

/** Le message qui passe en bas des pages du gérant. */
function notifier(message, reussi = true) {
    elt('popup-message').textContent = message;
    elt('popup-feedback').className = `popup ${reussi ? 'success' : 'error'}`;
    clearTimeout(notifier.minuterie);
    notifier.minuterie = setTimeout(() => fermer('popup-feedback'), 4000);
}

const COULEURS_PAIEMENT = { CB: '#3498db', CCE: '#f39c12', ESPECE: '#27ae60', MIXTE: '#8e44ad' };

/** Une vente, telle que l'employé et le gérant la voient. */
function carteVente(vente, origine = '', pied = '') {
    const div = document.createElement('div');
    div.className = 'trans-item';
    div.innerHTML = `
        <div class="trans-top">
            <span class="trans-time"><i class="far fa-clock"></i> ${vente.heure.slice(0, 5)}${origine}</span>
            <span class="trans-type" style="background:${COULEURS_PAIEMENT[vente.type_paiement]}">${vente.type_paiement}</span>
            <span class="trans-price">${euros(vente.prix)}</span>
        </div>
        <div class="trans-details">${echapper(vente.details)}</div>
        ${pied}`;
    return div;
}

/** Ce qu'un terminal de paiement affiche quand le serveur refuse. */
const ECRAN_REFUS = { code: 'CODE FAUX', solde: 'SOLDE INSUFFISANT', bloque: 'CARTE BLOQUÉE', inconnue: 'CARTE INCONNUE', cuve: 'CUVE VIDE' };
const ecranRefus = (erreur) => ECRAN_REFUS[erreur.motif] ?? 'OPÉRATION REFUSÉE';
