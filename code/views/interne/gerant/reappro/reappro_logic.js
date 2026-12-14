/**
 * code/views/interne/gerant/reappro/reappro_logic.js
 * Module gérant — Gestion des réapprovisionnements
 *
 * Ce module permet au gérant de gérer les commandes de réapprovisionnement :
 *   - Visualisation de toutes les commandes avec leur état et date prévue
 *   - Création manuelle d'une commande (carburants + produits boutique)
 *   - Modification de l'état et du contenu d'une commande existante
 *   - Suppression d'une commande inactive
 *
 * Cycle de vie d'une commande (etat) :
 *   a_venir → actif → termine
 *   inactif (créée mais non planifiée, ou annulée)
 *
 * Les commandes 'actif' dont la date est dépassée sont automatiquement
 * traitées par check_alertes_stock.php au chargement du dashboard
 * (application du stock + passage en 'termine').
 *
 * API utilisée : gerant_reappro.php
 *   GET  ?action=get_all         → Liste toutes les commandes
 *   GET  ?action=get_one&id=X    → Détail d'une commande
 *   POST action=create           → Crée une nouvelle commande
 *   POST action=update           → Modifie état/date/contenu
 *   POST action=delete           → Supprime une commande
 *
 * État du module :
 *   currentReaId      — ID de la commande sélectionnée dans le panneau latéral
 *   currentReaState   — État actuel (pour contrôler les actions disponibles)
 *   allProductsDB     — Cache des produits pour le formulaire de création
 *   allReapprosDB     — Cache de toutes les commandes affichées
 */

// ─── ÉTAT DU MODULE ───────────────────────────────────────────────────────────
let currentReaId           = null; // ID de la commande en cours de consultation/édition
let currentReaState        = '';   // État de la commande sélectionnée
let allProductsDB          = [];   // Cache produits pour le formulaire de création
let selectedCreateProducts = {};   // Produits sélectionnés lors d'une création
let allReapprosDB          = [];   // Cache de toutes les commandes

// Libellés et couleurs d'affichage par état (utilisés dans le rendu des badges)
const ETAT_LABELS = { actif: 'Actif', inactif: 'Inactif', a_venir: 'À venir', termine: 'Terminé ✓' };
const ETAT_COLORS = { actif: '#27ae60', inactif: '#c0392b', a_venir: '#f39c12', termine: '#2980b9' };

document.addEventListener('DOMContentLoaded', () => {
    loadList();
    fetchAllProducts();
});

// --- NAVIGATION PANNEAU DROIT ---
function showRightPane(paneId) {
    document.querySelectorAll('.right-view').forEach(v => {
        v.classList.remove('active');
        v.classList.add('hidden');
    });
    document.getElementById(paneId).classList.remove('hidden');
    document.getElementById(paneId).classList.add('active');
}

// --- VUE GAUCHE : LISTE ---
function loadList() {
    fetch('../../../../api/gerant_reappro.php?action=get_all_reappros')
        .then(res => res.json())
        .then(data => {
            if (data.status === 'success') {
                allReapprosDB = data.data;
                applyFilters();
            }
        });
}

function applyFilters() {
    const etat    = document.getElementById('filter-etat')?.value || '';
    const dateFrom = document.getElementById('filter-date-from')?.value || '';
    const dateTo   = document.getElementById('filter-date-to')?.value || '';
    const produit  = (document.getElementById('filter-produit')?.value || '').toLowerCase();

    const filtered = allReapprosDB.filter(r => {
        if (etat && r.etat !== etat) return false;
        if (dateFrom && (!r.date || r.date < dateFrom)) return false;
        if (dateTo   && (!r.date || r.date > dateTo))   return false;
        if (produit  && !(r.contenu_resume || '').toLowerCase().includes(produit)) return false;
        return true;
    });
    renderList(filtered);
}

function resetFilters() {
    document.getElementById('filter-etat').value = '';
    document.getElementById('filter-date-from').value = '';
    document.getElementById('filter-date-to').value = '';
    document.getElementById('filter-produit').value = '';
    applyFilters();
}

function renderList(data) {
    const tbody = document.getElementById('list-tbody');
    tbody.innerHTML = '';
    data.forEach(r => {
        const tr = document.createElement('tr');
        const dateAffichage = r.date ? r.date : '--/--/----';
        const etatAffichage = ETAT_LABELS[r.etat] || r.etat;
        const colorHex = ETAT_COLORS[r.etat] || '#2c3e50';
        
        const isRecurring = (r.intervalle_jours && r.intervalle_jours > 0);
        const emojiChrono = isRecurring ? '⏱️ ' : '';

        tr.className = (currentReaId == r.rea_id) ? 'selected-row' : '';
        tr.innerHTML = `
            <td>${emojiChrono}Réappro #${r.rea_id}</td>
            <td style="color:${colorHex}; font-weight:bold;">${etatAffichage}</td>
            <td>${dateAffichage}</td>
        `;
        tr.onclick = () => {
            document.querySelectorAll('#list-tbody tr').forEach(row => row.classList.remove('selected-row'));
            tr.classList.add('selected-row');
            loadDetail(r.rea_id);
        };
        tbody.appendChild(tr);
    });
}

// --- VUE DROITE : DETAILS ---
function loadDetail(rea_id) {
    const formData = new FormData();
    formData.append('action', 'get_reappro_details');
    formData.append('rea_id', rea_id);

    fetch('../../../../api/gerant_reappro.php', { method: 'POST', body: formData })
        .then(res => res.json())
        .then(data => {
            if (data.status === 'success') {
                currentReaId = data.reappro.rea_id;
                currentReaState = data.reappro.etat;

                document.getElementById('detail-title').innerText = `Réapro #${currentReaId}`;
                
                const isLocked = (currentReaState === 'termine');

                document.getElementById('detail-date-input').value = data.reappro.date ? data.reappro.date : '';
                document.getElementById('detail-date-input').disabled = isLocked;
                
                document.getElementById('detail-interval-input').value = data.reappro.intervalle_jours || '';
                document.getElementById('detail-interval-input').disabled = isLocked;

                const list = document.getElementById('detail-items-list');
                list.innerHTML = '';

                data.contenu.forEach(item => {
                    const div = document.createElement('div');
                    div.className = 'detail-item';
                    div.innerHTML = `
                        <span>${item.libelle}</span>
                        <div style="display:flex; align-items:center; gap:5px;">
                            <span style="color:#7f8c8d; font-size:0.8em;">qté</span>
                            <input type="number" class="d-qte" data-id="${item.pro_id}" data-type="${item.type_article}" value="${item.qte}" min="0" ${isLocked ? 'disabled' : ''}>
                        </div>
                    `;
                    list.appendChild(div);
                });

                document.getElementById('btn-annuler').style.display  = (currentReaState === 'inactif' || currentReaState === 'termine') ? 'none' : 'block';
                document.getElementById('btn-valider-detail').style.display = isLocked ? 'none' : 'inline-block';

                showRightPane('pane-detail');
            }
        });
}

function saveDetails() {
    if (currentReaState === 'termine') {
        showModal("⚠️ Impossible de modifier un réappro terminé", true);
        return;
    }

    const inputs = document.querySelectorAll('.d-qte');
    let items = [];
    let hasError = false;

    inputs.forEach(inp => {
        let val = parseFloat(inp.value);
        if (isNaN(val) || val < 0) hasError = true;
        else items.push({ pro_id: inp.dataset.id, qte: val, type: inp.dataset.type });
    });

    if (hasError) {
        showModal("⚠️ Vérifiez les quantités", true);
        return;
    }

    const formData = new FormData();
    formData.append('action', 'update_reappro');
    formData.append('rea_id', currentReaId);
    formData.append('items', JSON.stringify(items));
    
    const dateVal = document.getElementById('detail-date-input').value;
    if (dateVal) formData.append('date', dateVal);
    
    const intervalVal = document.getElementById('detail-interval-input').value;
    if (intervalVal) formData.append('intervalle_jours', intervalVal);

    fetch('../../../../api/gerant_reappro.php', { method: 'POST', body: formData })
        .then(res => res.json())
        .then(data => {
            if (data.status === 'success') {
                showModal("✔ Changements sauvegardés !");
                loadList();
                loadDetail(currentReaId);
            } else {
                showModal("⚠️ " + data.message, true);
            }
        });
}

// --- VUE DROITE : CREATION ---
function fetchAllProducts() {
    fetch('../../../../api/gerant_reappro.php?action=get_all_products')
        .then(res => res.json())
        .then(data => {
            if (data.status === 'success') {
                allProductsDB = data.data;
            }
        });
}

function openCreateView() {
    currentReaId = null;
    document.querySelectorAll('#list-tbody tr').forEach(row => row.classList.remove('selected-row'));
    
    selectedCreateProducts = {};
    document.getElementById('search-product').value = "";
    renderCreateLeftList("");
    renderCreateRightList();
    showRightPane('pane-create');
}

function filterProducts() {
    const query = document.getElementById('search-product').value.toLowerCase();
    renderCreateLeftList(query);
}

function renderCreateLeftList(query) {
    const list = document.getElementById('create-all-products');
    list.innerHTML = '';

    allProductsDB.forEach(p => {
        if (p.libelle.toLowerCase().includes(query)) {
            const isChecked = selectedCreateProducts[p.id] !== undefined;
            const icon = p.emoji ? p.emoji : (p.type_article === 'Energie' ? '⛽' : '📦');
            
            const div = document.createElement('div');
            div.className = 'prod-item-small';
            div.innerHTML = `
                <span>${icon} ${p.libelle}</span>
                <input type="checkbox" ${isChecked ? 'checked' : ''} onchange="toggleProductSelection('${p.id}', '${p.libelle.replace(/'/g, "\\'")}', '${p.type_article}', this.checked)">
            `;
            list.appendChild(div);
        }
    });
}

function toggleProductSelection(pro_id, libelle, type_article, isChecked) {
    if (isChecked) {
        let defaultQte = type_article === 'Energie' ? 1000 : 50;
        selectedCreateProducts[pro_id] = { libelle: libelle, qte: defaultQte, type: type_article };
    } else {
        delete selectedCreateProducts[pro_id];
    }
    renderCreateRightList();
}

function renderCreateRightList() {
    const list = document.getElementById('create-selected-products');
    list.innerHTML = '';

    const keys = Object.keys(selectedCreateProducts);
    if (keys.length === 0) {
        list.innerHTML = '<div class="empty-msg">Cochez des produits.</div>';
        return;
    }

    keys.forEach(id => {
        const item = selectedCreateProducts[id];
        const div = document.createElement('div');
        div.className = 'prod-item-small';
        div.innerHTML = `
            <span>${item.libelle}</span>
            <div>
                <input type="number" value="${item.qte}" min="1" style="width:50px; text-align:center; padding:2px;" onchange="updateCreateQty('${id}', this.value)">
            </div>
        `;
        list.appendChild(div);
    });
}

function updateCreateQty(pro_id, val) {
    let parsed = parseInt(val);
    if (!isNaN(parsed) && parsed > 0) selectedCreateProducts[pro_id].qte = parsed;
}

function saveNewReappro(etat, dateString, intervalle = null) {
    const keys = Object.keys(selectedCreateProducts);
    if (keys.length === 0) {
        showModal("⚠️ Veuillez sélectionner au moins un produit.", true);
        return;
    }

    let items = keys.map(id => ({ 
        pro_id: id, 
        qte: selectedCreateProducts[id].qte, 
        type: selectedCreateProducts[id].type 
    }));

    const formData = new FormData();
    formData.append('action', 'create_reappro');
    
    // L'état exact est recalculé en PHP, on passe juste les infos
    if (dateString) formData.append('date', dateString);
    if (intervalle) formData.append('intervalle_jours', intervalle);
    formData.append('items', JSON.stringify(items));

    fetch('../../../../api/gerant_reappro.php', { method: 'POST', body: formData })
        .then(res => res.json())
        .then(data => {
            if (data.status === 'success') {
                closeModals();
                showModal("✔ Nouveau réapprovisionnement créé !");
                loadList();
                showRightPane('pane-placeholder'); 
            } else {
                showModal("⚠️ " + data.message, true);
            }
        });
}

// --- MODALS ---
function showModal(msg, isError = false) {
    const content = document.getElementById('modal-content');
    content.innerText = msg;
    if (isError) content.classList.add('error-text');
    else content.classList.remove('error-text');
    document.getElementById('modal-msg').classList.remove('hidden');
}

function openDateModal() {
    document.getElementById('input-date-program').value = "";
    document.getElementById('input-interval-program').value = "";
    document.getElementById('modal-date').classList.remove('hidden');
}

function confirmDate() {
    const dateVal = document.getElementById('input-date-program').value;
    const intervalVal = document.getElementById('input-interval-program').value;
    
    if (!dateVal) {
        alert("Veuillez sélectionner une date.");
        return;
    }
    
    const today = new Date().toISOString().split('T')[0];
    if (dateVal < today) {
        alert("Veuillez sélectionner une date future ou celle d'aujourd'hui.");
        return;
    }
    
    saveNewReappro('a_venir', dateVal, intervalVal);
}

function closeModals() {
    document.querySelectorAll('.modal-overlay').forEach(m => m.classList.add('hidden'));
}

function askCancelReappro() {
    document.getElementById('modal-confirm-cancel-rea').classList.remove('hidden');
}

function confirmCancelReappro() {
    document.getElementById('modal-confirm-cancel-rea').classList.add('hidden');
    
    const formData = new FormData();
    formData.append('action', 'change_state');
    formData.append('rea_id', currentReaId);
    formData.append('etat', 'inactif');

    fetch('../../../../api/gerant_reappro.php', { method: 'POST', body: formData })
        .then(res => res.json())
        .then(data => {
            if (data.status === 'success') {
                showModal("✔ Réapprovisionnement désactivé");
                loadList(); 
                loadDetail(currentReaId); 
            } else {
                showModal("⚠️ " + data.message, true);
            }
        });
}

function closeCancelReapproModal() {
    document.getElementById('modal-confirm-cancel-rea').classList.add('hidden');
}