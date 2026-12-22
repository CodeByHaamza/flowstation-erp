/* La fin commune à la pompe et à la borne : un reçu, ou une imprimante en panne une fois sur cinq. */

const DELAI_SANS_REPONSE = 60;
let retourAccueil;

function quitter() {
    window.location.href = 'index.php';
}

/** Sans réponse au bout d'une minute, l'automate revient à l'accueil pour le client suivant. */
function proposerRecu(vue) {
    vue.style.display = 'flex';
    retourAccueil = setTimeout(quitter, DELAI_SANS_REPONSE * 1000);
}

/** « recu » est ce que le serveur a encaissé : { nom, quantite, prix, montant }. */
function imprimerRecu({ nom, quantite, prix, montant }, unite, vuePanne) {
    clearTimeout(retourAccueil);
    if (Math.random() < 0.2) {
        vuePanne.style.display = 'flex';
        return;
    }
    document.querySelector('.content').insertAdjacentHTML('beforeend', `
        <div class="receipt-container">
            <div class="receipt-paper-anim anim-print" id="printable-area">
                <div class="r-logo">STATION 4E</div>
                <div class="r-header">Reçu Automate<br>${new Date().toLocaleString('fr-FR')}</div>
                <div class="r-dashed"></div>
                <div class="r-item"><span>${echapper(nom)}</span><span>${quantite.toFixed(2)} ${unite}</span></div>
                <div style="font-size:0.7em;">Prix/${unite} : ${euros(prix)}</div>
                <div class="r-dashed"></div>
                <div class="r-total">TOTAL : ${euros(montant)}</div>
                <div class="r-footer">Merci et à bientôt !</div>
                <div class="r-barcode">|||| |||| || ||||</div>
            </div>
        </div>`);
    setTimeout(() => {
        window.print();
        setTimeout(quitter, 2000);
    }, 2000);
}
