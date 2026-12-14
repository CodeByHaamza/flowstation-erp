/**
 * code/views/interne/gerant/tarifs/tarifs_logic.js
 * Module gérant — Gestion des tarifs et des stocks
 *
 * Permet au gérant de consulter et modifier :
 *   - Les prix des carburants (SP95, SP98, Diesel, E85...)
 *   - Les tarifs de recharge électrique (rapide / lente)
 *   - Les prix et stocks des produits boutique
 *   - Ajout et suppression de produits du catalogue
 *   - Modification du minimum livrable pour les carburants
 *
 * API utilisée : gerant_tarifs.php
 *   GET  ?action=get_all           → Récupère tous les tarifs et produits
 *   POST action=update_carburant   → Modifie le prix d'un carburant
 *   POST action=update_electricite → Modifie le tarif électrique
 *   POST action=update_produit     → Modifie prix/stock d'un produit
 *   POST action=add_produit        → Ajoute un nouveau produit
 *   POST action=delete_produit     → Supprime un produit du catalogue
 *
 * État du module :
 *   currentEditId          — ID de l'élément en cours d'édition
 *   currentEditType        — Type : "carburant" | "electricite" | "produit"
 *   currentEditMinLivrable — Volume minimum livrable (carburants uniquement)
 *   allTarifsDB            — Cache complet des tarifs chargés depuis l'API
 */

// ─── ÉTAT DU MODULE ───────────────────────────────────────────────────────────
let currentEditId          = null; // ID de la ligne en cours d'édition dans la modale
let currentEditType        = null; // Type de l'élément édité
let currentEditMinLivrable = null; // Minimum livrable (carburant seulement)
let allTarifsDB            = [];   // Cache de tous les articles (carburants + élec + produits)

document.addEventListener('DOMContentLoaded', () => {
    loadData(); // Charge tous les tarifs au démarrage du module
});

function loadData() {
    fetch('../../../../api/gerant_tarifs.php?action=get_all')
        .then(res => res.json())
        .then(data => {
            if (data.status === 'success') {
                allTarifsDB = data.data.items; 
                filterTarifs(); 
            }
        });
}

function filterTarifs() {
    const query = document.getElementById('search-tarif').value.toLowerCase();
    const filteredItems = allTarifsDB.filter(item => item.libelle.toLowerCase().includes(query));
    renderInventaire(filteredItems);
}

function renderInventaire(items) {
    const list = document.getElementById('list-items');
    list.innerHTML = '';
    const fuels = items.filter(i => i.type === 'fuel');
    const elecs = items.filter(i => i.type === 'electric');
    const prods = items.filter(i => i.type === 'product');
    const sortedItems = [...fuels, ...elecs, ...prods];

    sortedItems.forEach(item => {
        let icon = '📦';
        if (item.type === 'fuel') icon = '⛽';
        else if (item.type === 'electric') icon = '⚡';
        else if (item.emoji) icon = item.emoji;

        const div = document.createElement('div');
        div.className = 'item-row';
        const minLiv = item.type === 'fuel' ? item.min_livrable : null;
        const stockVal = item.type === 'product' ? item.stock : null;
        
        const stockBadge = stockVal !== null
            ? `<span class="item-stock" style="background:${parseInt(stockVal) <= 5 ? '#e74c3c' : parseInt(stockVal) <= 15 ? '#f39c12' : '#2ecc71'};">qté : ${stockVal}</span>`
            : `<span></span>`;

        div.innerHTML = `
            <span class="item-icon">${icon}</span>
            <span class="item-name">${item.libelle}</span>
            ${stockBadge}
            <span class="item-price">${parseFloat(item.prix).toFixed(2)}€</span>
            <button class="btn-edit" onclick="openModalEdit('${item.id}', '${item.type}', '${item.libelle.replace(/'/g, "\\'")}', ${item.prix}, ${minLiv !== null ? minLiv : 'null'}, ${stockVal !== null ? stockVal : 'null'})">Modifier</button>
        `;
        list.appendChild(div);
    });
}

function closeModals() { document.querySelectorAll('.modal-overlay').forEach(m => m.classList.add('hidden')); }
function showError(msg) { document.getElementById('error-msg').innerText = msg; document.getElementById('modal-error').classList.remove('hidden'); }
function showSuccess(msg) { document.getElementById('success-msg').innerText = msg; document.getElementById('modal-success').classList.remove('hidden'); loadData(); }

function openModalEdit(id, type, name, currentPrice, minLivrable, stock) {
    currentEditId = id; currentEditType = type; currentEditMinLivrable = minLivrable;
    document.getElementById('edit-name').innerText = name;
    document.getElementById('edit-old-price').innerText = currentPrice.toFixed(2) + "€";
    
    // --- MODIFICATION ICI : On pré-remplit le champ avec l'ancien prix ---
    document.getElementById('edit-new-price').value = currentPrice;

    const rowMin = document.getElementById('row-min-livrable');
    if (type === 'fuel' && minLivrable !== null) {
        document.getElementById('edit-min-livrable').value = minLivrable;
        rowMin.style.display = '';
    } else {
        rowMin.style.display = 'none';
    }

    const rowStock = document.getElementById('row-stock');
    if (type === 'product' && stock !== null) {
        document.getElementById('edit-stock').innerText = stock + ' unités';
        rowStock.style.display = '';
    } else {
        rowStock.style.display = 'none';
    }

    document.getElementById('modal-edit').classList.remove('hidden');
}

function savePrice() {
    const newPrice = parseFloat(document.getElementById('edit-new-price').value);
    if (isNaN(newPrice) || newPrice <= 0) {
        showError("Valeur entrée interdite !");
        return;
    }
    if (currentEditType === 'fuel') {
        const minLiv = parseFloat(document.getElementById('edit-min-livrable').value);
        if (isNaN(minLiv) || minLiv < 0) {
            showError("Le minimum livrable doit être un nombre positif ou 0 !");
            return;
        }
    }
    document.getElementById('modal-confirm-prix').classList.remove('hidden');
}

function cancelSavePrice() {
    document.getElementById('modal-confirm-prix').classList.add('hidden');
}

function confirmSavePrice() {
    document.getElementById('modal-confirm-prix').classList.add('hidden');

    const newPrice = parseFloat(document.getElementById('edit-new-price').value);
    const formData = new FormData();
    formData.append('action', 'update_price');
    formData.append('id', currentEditId);
    formData.append('type', currentEditType);
    formData.append('new_price', newPrice);
    if (currentEditType === 'fuel') {
        formData.append('min_livrable', parseFloat(document.getElementById('edit-min-livrable').value));
    }

    fetch('../../../../api/gerant_tarifs.php', { method: 'POST', body: formData })
        .then(res => res.json())
        .then(data => {
            closeModals();
            if (data.status === 'success') showSuccess("Valeur modifiée avec succès !");
            else showError("Erreur lors de la modification.");
        });
}

function openModalAdd() {
    document.getElementById('add-nom').value = ""; document.getElementById('add-prix').value = ""; document.getElementById('add-code').value = ""; document.getElementById('add-emoji').value = "";
    document.getElementById('modal-add').classList.remove('hidden');
}

function estUnEmoji(str) { return /\p{Emoji}/u.test(str); }

function saveProduct() {
    const nom = document.getElementById('add-nom').value.trim(); const prix = parseFloat(document.getElementById('add-prix').value); const code = document.getElementById('add-code').value.trim(); let emoji = document.getElementById('add-emoji').value.trim();
    if (!nom || isNaN(prix) || prix <= 0) { showError("Le nom et un prix valide (> 0) sont requis !"); return; }
    if (emoji === "") { emoji = "📦"; } else if (!estUnEmoji(emoji)) { showError("Le champ Emoji doit contenir un Emoji valide !"); return; }
    const formData = new FormData();
    formData.append('action', 'add_product'); formData.append('libelle', nom); formData.append('code', code); formData.append('prix', prix); formData.append('emoji', emoji);
    fetch('../../../../api/gerant_tarifs.php', { method: 'POST', body: formData })
        .then(res => res.json())
        .then(data => {
            closeModals();
            if (data.status === 'success') { document.getElementById('search-tarif').value = ""; showSuccess("Produit ajouté avec succès !"); }
            else { showError("Erreur lors de l'ajout."); }
        });
}