/* Les cartes clients : en créer une, remplacer une carte perdue contre 10 €, consulter un solde. */

const PRIX_REEDITION = 10;

let client = null;         // Les coordonnées saisies
let ancienneCarte = null;  // La carte à remplacer, pendant que le client paie

ecouter({
    paiement_ok({ demandeur }) {
        if (demandeur === 'cartes' && ancienneCarte) {
            afficherModal('Paiement accepté ✅<br>Scannez la carte de remplacement.', 'Scanner', scannerRemplacement);
        }
    },
    paiement_refuse({ demandeur, message }) {
        if (demandeur === 'cartes' && ancienneCarte) {
            ancienneCarte = null;
            afficherModal(`Le paiement n'est pas passé.<br>${echapper(message)}`);
        }
    },
});

window.switchTab = function(onglet) {
    ['creation', 'reedition', 'consultation'].forEach((nom, i) => {
        elt(`form-${nom}`).classList.toggle('hidden', nom !== onglet);
        elt(`form-${nom}`).classList.toggle('active', nom === onglet);
        document.querySelectorAll('.tab-btn')[i].classList.toggle('active', nom === onglet);
    });
};

/** Lit un formulaire. « c » est la création, « r » la réédition. */
function lireClient(prefixe) {
    const valeurs = Object.fromEntries(['nom', 'prenom', 'email', 'tel'].map((champ) => [champ, elt(`${prefixe}-${champ}`).value.trim()]));
    const erreur = Object.values(valeurs).includes('') ? 'Remplissez tous les champs.'
        : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valeurs.email) ? 'L\'adresse e-mail est invalide.'
        : !/^\d{10}$/.test(valeurs.tel) ? 'Le numéro doit avoir dix chiffres.' : null;
    if (erreur) afficherModal(erreur);
    return erreur ? null : valeurs;
}

/* ------------------------------------------------------------------ création */

window.validerCreation = function() {
    client = lireClient('c');
    if (client) afficherModal('Informations validées.<br>Scannez la nouvelle carte.', 'Scanner', scannerCreation);
};

function scannerCreation() {
    scanner('Numéro de la nouvelle carte :', (carte) => faire('cartes', 'creer', { carte, ...client }), 'La carte est créée ✅<br>Son code se choisit au terminal.', scannerCreation);
}

/** Demande un numéro de carte et l'enregistre. Après un refus, la carte peut être scannée de nouveau. */
async function scanner(question, enregistrer, succes, recommencer) {
    const numero = prompt(question)?.trim();
    if (!numero) return;
    try {
        await enregistrer(numero);
        ancienneCarte = null;
        document.querySelectorAll('input').forEach((champ) => { champ.value = ''; });
        afficherModal(succes);
    } catch (erreur) {
        afficherModal(echapper(erreur.message), 'Scanner', recommencer);
    }
}

/* ------------------------------------------------------------------ réédition */

window.validerRecherche = async function() {
    client = lireClient('r');
    if (!client) return;
    try {
        ancienneCarte = (await faire('cartes', 'chercher', client)).carte;
    } catch (erreur) {
        afficherModal(echapper(erreur.message));
        return;
    }
    afficherModal(`Client trouvé.<br>Faites régler ${PRIX_REEDITION} € sur le terminal.`, 'En attente...', null);
    diffuser('payer', { moyen: 'cb', montant: PRIX_REEDITION, demandeur: 'cartes' });
};

function scannerRemplacement() {
    scanner('Numéro de la carte de remplacement :', async (nouvelle) => {
        await faire('cartes', 'remplacer', { ancienne: ancienneCarte, nouvelle });
        diffuser('ventes_modifiees');
    }, 'La carte est remplacée ✅<br>Son solde est conservé.', scannerRemplacement);
}

/* ------------------------------------------------------------------ consultation */

window.validerConsultation = async function() {
    const carte = elt('cons-id').value.trim();
    elt('cons-result').style.display = 'none';
    elt('cons-error').style.display = 'none';
    try {
        const { nom, solde, dernier_apport: apport, ventes } = await lire('cartes', 'consulter', { carte });
        elt('cons-nom').innerText = `${nom} — Carte n° ${carte}`;
        elt('cons-solde').innerText = euros(solde);
        elt('cons-last-apport').innerText = apport ? `${euros(apport.montant)} le ${enDate(apport.date)}` : 'Aucun rechargement';
        elt('cons-transactions').innerHTML = ventes.length
            ? `<div class="tx-row tx-header"><span>Date</span><span>Heure</span><span style="text-align:center;">Mode</span><span style="text-align:right;">Total</span></div>`
                + ventes.map((vente) => `
                    <div class="tx-row">
                        <span class="tx-date">${enDate(vente.date)}</span>
                        <span class="tx-heure">${vente.heure.slice(0, 5)}</span>
                        <span class="tx-type">${vente.type_paiement}</span>
                        <span class="tx-montant">${euros(vente.prix)}</span>
                    </div>`).join('')
            : '<div style="padding:10px; color:#7f8c8d; text-align:center;">Aucune transaction</div>';
        elt('cons-result').style.display = 'block';
    } catch (erreur) {
        elt('cons-error').innerText = erreur.message;
        elt('cons-error').style.display = 'block';
    }
};

/* ------------------------------------------------------------------ fenêtre */

/** Sans action, le bouton attend : le client est en train de payer. */
function afficherModal(html, bouton = 'OK', action = closeModal) {
    elt('modal-content').innerHTML = html;
    const btn = elt('modal-btn-action');
    btn.innerText = bouton;
    btn.disabled = action === null;
    btn.onclick = action && (() => { closeModal(); action(); });
    ouvrir('modal-overlay');
}

window.closeModal = () => fermer('modal-overlay');
