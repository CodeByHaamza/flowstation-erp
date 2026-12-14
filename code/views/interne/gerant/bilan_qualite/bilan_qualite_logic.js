/**
 * code/views/interne/gerant/bilan_qualite/bilan_qualite_logic.js
 * Module gérant — Bilans qualité
 *
 * Ce module permet au gérant de créer et gérer les rapports de bilan qualité :
 *   - Visualisation de tous les bilans existants (liste)
 *   - Création d'un nouveau bilan avec champs libres
 *   - Sauvegarde de brouillons (localStorage)
 *   - Finalisation et envoi du bilan (enregistrement en BDD)
 *   - Consultation et export des bilans validés
 *
 * API utilisée : api_bilan_qualite.php
 *   GET  ?action=get_all         → Liste tous les bilans
 *   GET  ?action=get_one&id=X    → Détail d'un bilan
 *   POST action=create           → Crée/finalise un bilan
 *   POST action=delete&id=X      → Supprime un bilan
 *
 * Fonctionnalité brouillon :
 *   Les bilans en cours de saisie sont sauvegardés dans localStorage
 *   sous la clé "bilan_brouillon". Ils sont proposés à la restauration
 *   au prochain chargement du module.
 *
 * État du module :
 *   bilans         — Cache de tous les bilans chargés depuis l'API
 *   currentBilanId — ID du bilan en cours de consultation/édition (null = nouveau)
 *   API_URL        — Chemin vers l'endpoint REST
 */

// ─── ÉTAT DU MODULE ───────────────────────────────────────────────────────────
let bilans          = [];   // Cache de tous les bilans qualité
let currentBilanId  = null; // ID du bilan sélectionné (null = formulaire vide)
const API_URL       = '../../../../api/api_bilan_qualite.php';

document.addEventListener('DOMContentLoaded', () => {
    loadBilans(); // Charge la liste des bilans existants

    document.getElementById('btn-new').addEventListener('click', showNewForm);
    
    // Bouton pour sauvegarder en local (fichier txt)
    document.getElementById('btn-save-draft').addEventListener('click', saveDraft);

    // Soumission pour pousser en BDD
    document.getElementById('bilan-form').addEventListener('submit', (e) => {
        e.preventDefault();
        pushToBDD();
    });
});

function loadBilans() {
    fetch(`${API_URL}?action=list`)
        .then(res => res.json())
        .then(data => {
            // Tri décroissant : le plus récent en haut (basé sur la date)
            bilans = data.sort((a, b) => new Date(b.date) - new Date(a.date));
            renderList();
        })
        .catch(err => {
            console.error('Erreur API:', err);
            document.getElementById('bilan-list').innerHTML = `<div style="padding:20px; color:#e74c3c; text-align:center;">Erreur de chargement.</div>`;
        });
}

function renderList() {
    const container = document.getElementById('bilan-list');
    container.innerHTML = '';

    if(bilans.length === 0) {
        container.innerHTML = '<div style="padding: 20px; color:#7f8c8d; text-align:center;">Aucun bilan.</div>';
        return;
    }

    bilans.forEach(bilan => {
        const div = document.createElement('div');
        div.className = 'bilan-item';
        if (currentBilanId === bilan.bil_id) div.classList.add('active');

        // L'API nous dit si c'est un brouillon ou s'il est envoyé
        const isEnvoye = bilan.statut === 'Envoyé';
        const badgeClass = isEnvoye ? 'badge-status-archived' : 'badge-status-pending';
        const badgeText = isEnvoye ? '<i class="fas fa-check"></i> Validé (BDD)' : '<i class="fas fa-edit"></i> Brouillon';

        div.innerHTML = `
            <div class="bilan-item-title"><i class="fas fa-user-tie"></i> DR : ${bilan.nom_dr || 'Non défini'}</div>
            <div class="bilan-item-date"><i class="far fa-calendar-alt"></i> ${bilan.date}</div>
            <span class="badge ${badgeClass}">${badgeText}</span>
        `;

        div.onclick = () => showBilan(bilan.bil_id);
        container.appendChild(div);
    });
}

function showNewForm() {
    currentBilanId = null;
    document.getElementById('empty-state').classList.add('hidden');
    const form = document.getElementById('bilan-form');
    form.classList.remove('hidden');
    
    form.reset();
    document.getElementById('bil_id').value = '';
    document.getElementById('date').valueAsDate = new Date();
    document.getElementById('form-title').innerHTML = '<i class="fas fa-plus-circle"></i> Créer un bilan';
    
    const badge = document.getElementById('form-status-badge');
    badge.className = 'badge badge-status-pending';
    badge.innerText = 'Nouveau (Non enregistré)';

    enableForm(true);
    renderList(); // Retire la surbrillance
}

function showBilan(id) {
    currentBilanId = id;
    const bilan = bilans.find(b => b.bil_id == id);
    if(!bilan) return;

    document.getElementById('empty-state').classList.add('hidden');
    const form = document.getElementById('bilan-form');
    form.classList.remove('hidden');

    document.getElementById('bil_id').value = bilan.bil_id;
    document.getElementById('date').value = bilan.date;
    document.getElementById('nom_g').value = bilan.nom_g;
    document.getElementById('nom_dr').value = bilan.nom_dr;
    document.getElementById('contenu').value = bilan.contenu;

    const isEnvoye = bilan.statut === 'Envoyé';
    
    document.getElementById('form-title').innerHTML = isEnvoye 
        ? '<i class="fas fa-lock"></i> Bilan Validé' 
        : '<i class="fas fa-edit"></i> Édition Brouillon';
    
    const badge = document.getElementById('form-status-badge');
    badge.className = isEnvoye ? 'badge badge-status-archived' : 'badge badge-status-pending';
    badge.innerText = isEnvoye ? 'Archivé en BDD' : 'Brouillon Local';

    enableForm(!isEnvoye);
    renderList(); // Met en surbrillance l'item actif
}

function enableForm(isEnabled) {
    document.getElementById('date').disabled = !isEnabled;
    document.getElementById('nom_g').disabled = !isEnabled;
    document.getElementById('nom_dr').disabled = !isEnabled;
    document.getElementById('contenu').disabled = !isEnabled;
    
    if (isEnabled) {
        document.getElementById('form-actions').classList.remove('hidden');
    } else {
        document.getElementById('form-actions').classList.add('hidden');
    }
}

function saveDraft() {
    const formData = new FormData(document.getElementById('bilan-form'));
    formData.append('action', 'draft');

    fetch(API_URL, {
        method: 'POST',
        body: formData
    })
    .then(res => res.json())
    .then(data => {
        if(data.success) {
            showPopup('Brouillon sauvegardé en mémoire.', true);
            currentBilanId = data.bil_id; // Récupère l'ID généré pour le .txt
            document.getElementById('bil_id').value = data.bil_id;
            loadBilans(); // Recharge la liste pour intégrer le brouillon
        } else {
            showPopup('Erreur lors de la sauvegarde.', false);
        }
    })
    .catch(() => showPopup('Erreur réseau.', false));
}

function pushToBDD() {
    const formData = new FormData(document.getElementById('bilan-form'));
    formData.append('action', 'push');

    fetch(API_URL, {
        method: 'POST',
        body: formData
    })
    .then(res => res.json())
    .then(data => {
        if(data.success) {
            showPopup('Bilan archivé définitivement dans la BDD !', true);
            currentBilanId = null;
            document.getElementById('bilan-form').classList.add('hidden');
            document.getElementById('empty-state').classList.remove('hidden');
            loadBilans(); // Recharge pour afficher depuis la BDD
        } else {
            showPopup(data.message, false);
        }
    })
    .catch(() => showPopup('Erreur réseau.', false));
}

function showPopup(message, isSuccess) {
    const popupFeedback = document.getElementById('popup-feedback');
    const popupMessage = document.getElementById('popup-message');
    
    popupMessage.textContent = message;
    popupFeedback.className = `popup ${isSuccess ? 'success' : 'error'}`;
    popupFeedback.classList.remove('hidden');
    
    setTimeout(() => popupFeedback.classList.add('hidden'), 3000); 
}