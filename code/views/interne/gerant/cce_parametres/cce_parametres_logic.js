/* Le programme de fidélité : le minimum d'une recharge, et le bonus offert à partir de chaque montant. */

let paliers = [];
let supprimes = [];
let aRetirer = null;

document.addEventListener('DOMContentLoaded', charger);

async function charger() {
    try {
        const reponse = await lire('tarifs', 'fidelite');
        ({ paliers, supprimes } = reponse);
        elt('min-crediter').value = reponse.minimum;
        afficher();
    } catch (erreur) {
        annoncer(erreur.message, false);
    }
}

function afficher() {
    elt('list-bonus').replaceChildren(...paliers.map((palier, i) => {
        const ligne = document.createElement('div');
        ligne.className = 'bonus-row';
        ligne.innerHTML = `
            <span>Palier ${i + 1} :</span>
            <input type="number" min="1" value="${palier.tranche}" placeholder="€" aria-label="À partir de">
            <span>Bonus :</span>
            <input type="number" min="0" value="${palier.bonus}" placeholder="€" aria-label="Bonus">
            <button class="btn-del-bonus">X</button>`;
        const [tranche, bonus] = ligne.querySelectorAll('input');
        tranche.oninput = () => { palier.tranche = tranche.value; };
        bonus.oninput = () => { palier.bonus = bonus.value; };
        ligne.querySelector('button').onclick = () => {
            aRetirer = i;
            ouvrir('modal-confirm-tranche');
        };
        return ligne;
    }));

    const bouton = elt('btn-recover-bonus');
    bouton.disabled = supprimes.length === 0;
    bouton.innerText = supprimes.length ? `Récupérer un palier (${supprimes.length})` : 'Récupérer un palier';
    bouton.style.opacity = supprimes.length ? 1 : 0.5;
    bouton.style.cursor = supprimes.length ? 'pointer' : 'not-allowed';
}

window.addBonusRow = function() {
    paliers.push({ tranche: '', bonus: '' });
    afficher();
    elt('list-bonus').scrollTop = elt('list-bonus').scrollHeight;
};

window.confirmRemoveTranche = function() {
    paliers.splice(aRetirer, 1);
    fermer('modal-confirm-tranche');
    afficher();
};

window.cancelRemoveTranche = () => fermer('modal-confirm-tranche');

window.openRecoverModal = function() {
    elt('list-deleted-bonus').replaceChildren(...supprimes.map((palier, i) => {
        const ligne = document.createElement('div');
        ligne.style.cssText = 'display:flex; justify-content:space-between; align-items:center; padding:10px; border-bottom:1px solid #eee;';
        ligne.innerHTML = `
            <span style="color:#2c3e50;">À partir de <b>${euros(palier.tranche)}</b> : <b>${euros(palier.bonus)}</b> offerts</span>
            <button style="background:#2ecc71; color:white; border:none; padding:5px 12px; border-radius:5px; cursor:pointer; font-weight:bold; font-size:1.1em;">+</button>`;
        ligne.querySelector('button').onclick = () => recuperer(i);
        return ligne;
    }));
    ouvrir('modal-recover');
};

function recuperer(i) {
    if (paliers.some((palier) => Number(palier.tranche) === Number(supprimes[i].tranche))) {
        annoncer('Ce palier est déjà dans la liste.', false);
        return;
    }
    paliers.push(...supprimes.splice(i, 1));
    afficher();
    if (supprimes.length) openRecoverModal();
    else fermer('modal-recover');
}

window.closeModals = () => document.querySelectorAll('.modal-overlay').forEach((modal) => modal.classList.add('hidden'));

function annoncer(message, reussi = true) {
    closeModals();
    elt(reussi ? 'success-msg' : 'error-msg').innerText = message;
    ouvrir(reussi ? 'modal-success' : 'modal-error');
}

async function enregistrer(action, valeurs, message) {
    try {
        await faire('tarifs', action, valeurs);
        annoncer(message);
        charger();
    } catch (erreur) {
        annoncer(erreur.message, false);
    }
}

window.saveMinCrediter = () => enregistrer('minimum', { minimum: elt('min-crediter').value }, 'Minimum enregistré.');
window.saveBonus = () => enregistrer('paliers', { paliers: paliers.filter((p) => p.tranche !== '' && p.bonus !== '') }, 'Paliers enregistrés.');
