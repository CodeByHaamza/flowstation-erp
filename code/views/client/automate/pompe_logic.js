/* La pompe. Elle ne s'ouvre que si le serveur a accepté un paiement, et c'est lui qui calcule le montant final. */

const LITRES_PAR_SECONDE = 1.6;

let plein = null;      // Ce que le serveur a autorisé : { nom, prix, maximum }
let reservoir = 0;     // Ce que le réservoir du client peut encore recevoir
let litres = 0;
let minuterie = null;
let recu = null;

document.addEventListener('DOMContentLoaded', async () => {
    const id = new URLSearchParams(location.search).get('id');
    const reponse = await lire('automate', 'plein');
    if (reponse.plein?.type === 'carburant') {
        plein = reponse.plein;
        reservoir = Math.floor(Math.random() * 40) + 20;
        elt('display-nom-carburant').innerText = plein.nom;
        elt('display-prix-litre').innerText = plein.prix.toFixed(2);
        elt('etape-paiement').style.display = 'none';
        elt('etape-pompe').style.display = 'flex';
    } else if (id) {
        elt('btn-simuler-paiement').onclick = () => { window.location.href = `paiement.php?type=carburant&id=${encodeURIComponent(id)}`; };
    } else {
        quitter();
    }
});

function servir(quantite) {
    const limite = Math.min(reservoir, plein.maximum);
    litres = Math.min(quantite, limite);
    elt('display-volume').innerText = litres.toFixed(2);
    elt('display-total').innerText = (litres * plein.prix).toFixed(2);
    elt('btn-ranger').disabled = false;
    if (litres === limite) {
        arreter();
        elt('msg-reservoir').innerText = limite === reservoir ? '⚠️ RÉSERVOIR PLEIN !' : '⚠️ MONTANT MAXIMUM ATTEINT';
        elt('msg-reservoir').style.display = 'block';
    }
}

function arreter() {
    clearInterval(minuterie);
    minuterie = null;
}

const gachette = elt('btn-servir');
gachette.addEventListener('pointerdown', () => {
    minuterie ??= setInterval(() => servir(litres + LITRES_PAR_SECONDE / 20), 50);
});
['pointerup', 'pointerleave', 'pointercancel'].forEach((evenement) => gachette.addEventListener(evenement, arreter));

elt('btn-ranger').onclick = terminer;
elt('btn-test-plein').onclick = () => {
    servir(40);
    terminer();
};

async function terminer() {
    arreter();
    document.querySelectorAll('.btn-action-pump').forEach((bouton) => { bouton.disabled = true; });
    try {
        recu = await faire('automate', 'terminer', { quantite: litres });
    } catch (erreur) {
        alert(erreur.message);
        quitter();
        return;
    }
    elt('fin-litres').innerText = recu.quantite.toFixed(2);
    elt('fin-total').innerText = recu.montant.toFixed(2);
    elt('modal-fin').style.display = 'flex';
}

elt('btn-ok').onclick = () => {
    elt('modal-fin').style.display = 'none';
    proposerRecu(elt('view-m5-automate'));
};

window.lancerSequenceImpressionAutomate = function() {
    elt('view-m5-automate').style.display = 'none';
    imprimerRecu(recu, 'L', elt('view-m6-automate'));
};
