/* La page de connexion. */

elt('connexion').addEventListener('submit', async (evenement) => {
    evenement.preventDefault();
    try {
        await faire('connexion', 'ouvrir', Object.fromEntries(new FormData(evenement.target)));
        window.location.href = `${RACINE}views/interne/dashboard/dashboard.php`;
    } catch (erreur) {
        elt('erreur').textContent = erreur.message;
        ouvrir('erreur');
    }
});
