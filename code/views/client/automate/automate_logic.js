/* L'accueil de l'automate : carburant ou électricité, puis le choix du carburant. */

window.choisirTypeEnergie = function(type) {
    if (type === 'electric') {
        window.location.href = 'borne.php';
        return;
    }
    elt('step-choice').style.display = 'none';
    elt('step-fuel-list').style.display = 'block';
};

window.retourChoixEnergie = function() {
    elt('step-fuel-list').style.display = 'none';
    elt('step-choice').style.display = 'flex';
};

document.addEventListener('DOMContentLoaded', async () => {
    const liste = elt('carburants-list');
    try {
        const { energies } = await lire('catalogue', 'energies');
        liste.replaceChildren(...energies.filter((e) => e.type === 'carburant').map((carburant) => {
            const carte = document.createElement('div');
            carte.className = `card-carburant${carburant.disponible ? '' : ' disabled'}`;
            carte.innerHTML = `<span>${echapper(carburant.nom)}</span><br><small>${carburant.prix.toFixed(2)} €/L</small>${carburant.disponible ? '' : '<span class="txt-indisponible">Indisponible</span>'}`;
            if (carburant.disponible) carte.onclick = () => { window.location.href = `pompe.php?id=${carburant.id}`; };
            return carte;
        }));
    } catch (erreur) {
        liste.textContent = erreur.message;
    }
});
