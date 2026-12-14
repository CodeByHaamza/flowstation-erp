/**
 * code/views/interne/gerant/incidents/incidents_logic.js
 * Module gérant — Gestion des fiches d'incidents
 *
 * Ce module permet au gérant de créer et suivre les fiches d'incidents :
 *   - Visualisation de toutes les fiches sous forme de liste
 *   - Création d'un nouvel incident (type, description, date)
 *   - Consultation du détail d'une fiche dans un panneau latéral
 *   - Archivage des fiches résolues
 *
 * Types d'incidents disponibles :
 *   CLIENT, EQUIPEMENT, SECURITE, AUTRE
 *
 * API utilisée : gerant_incidents.php
 *   GET  ?action=get_all          → Liste toutes les fiches (non archivées)
 *   GET  ?action=get_one&id=X     → Détail d'une fiche
 *   POST action=create            → Crée une nouvelle fiche
 *   POST action=archive&id=X      → Archive une fiche résolue
 *
 * Interface :
 *   - Liste à gauche (tableau scrollable)
 *   - Panneau de détail/édition à droite
 *   - Popup de feedback pour les confirmations (succès/erreur)
 *   - Confirmation inline pour l'archivage (évite les archivages accidentels)
 */

document.addEventListener('DOMContentLoaded', () => {
    const tbody = document.getElementById('incidents-tbody');
    const form = document.getElementById('form-incident');
    const paneTitle = document.getElementById('pane-title');
    const actionButtons = document.getElementById('action-buttons');
    const inlineConfirmArchive = document.getElementById('inline-confirm-archive');

    // Popup de retour utilisateur (succès / erreur)
    const popupFeedback = document.getElementById('popup-feedback');
    const popupMessage = document.getElementById('popup-message');

    let allIncidents = [];
    let currentIncidentId = null;
    let modeAction = 'create'; // 'create' ou 'update'

    // Gérer l'affichage des panneaux de droite
    function showRightPane(paneId) {
        document.querySelectorAll('.right-view').forEach(v => {
            v.classList.remove('active');
            v.classList.add('hidden');
        });
        document.getElementById(paneId).classList.remove('hidden');
        document.getElementById(paneId).classList.add('active');
    }

    // Charger la liste depuis l'API
    function loadIncidents() {
        fetch('../../../../api/gerant_incidents.php?action=list')
            .then(res => res.json())
            .then(data => {
                if (data.success) {
                    allIncidents = data.incidents;
                    renderTable();
                }
            });
    }

    // Afficher la table à gauche
    function renderTable() {
        tbody.innerHTML = '';
        if (allIncidents.length === 0) {
            tbody.innerHTML = `<tr><td colspan="3" style="text-align:center; padding:30px; color:#7f8c8d; font-style:italic;">Aucun incident enregistré.</td></tr>`;
            return;
        }

        allIncidents.forEach(inc => {
            const tr = document.createElement('tr');
            
            // Apparence du statut
            let statusHtml = '';
            if (inc.status === 'validated') {
                statusHtml = `<span class="badge-status-archived"><i class="fas fa-check-circle"></i> Archivé</span>`;
            } else {
                statusHtml = `<span class="badge-status-pending"><i class="fas fa-clock"></i> En attente</span>`;
            }

            // Mettre en surbrillance si c'est la ligne active
            if (currentIncidentId === inc.id) {
                tr.classList.add('selected-row');
            }

            tr.innerHTML = `
                <td><i class="far fa-calendar-alt" style="color:#7f8c8d;"></i> ${inc.date}<br><small style="color:#95a5a6;"><i class="far fa-clock"></i> ${inc.heure}</small></td>
                <td><span class="badge-type">${inc.type}</span></td>
                <td>${statusHtml}</td>
            `;

            // Clic sur une ligne -> Afficher le détail
            tr.addEventListener('click', () => {
                currentIncidentId = inc.id;
                renderTable(); // Pour mettre à jour la ligne sélectionnée (selected-row)
                loadDetailView(inc);
            });

            tbody.appendChild(tr);
        });
    }

    // Bouton "+ Nouveau"
    document.getElementById('btn-creer-incident').addEventListener('click', () => {
        currentIncidentId = null;
        renderTable(); // Retire la sélection de la table
        
        modeAction = 'create';
        paneTitle.innerHTML = "<i class='fas fa-plus-circle'></i> Créer un incident";
        form.reset();
        document.getElementById('inc-id').value = '';
        
        // Date et heure par défaut
        const now = new Date();
        document.getElementById('inc-date').value = now.toISOString().split('T')[0];
        document.getElementById('inc-heure').value = now.toTimeString().split(' ')[0].substring(0,5);

        enableForm(true);
        inlineConfirmArchive.classList.add('hidden');
        
        // Boutons de création
        actionButtons.innerHTML = `
            <button type="button" class="btn btn-secondary" onclick="document.getElementById('pane-placeholder').classList.add('active'); document.getElementById('pane-form').classList.add('hidden');">Annuler</button>
            <button type="submit" class="btn btn-primary"><i class="fas fa-save"></i> Enregistrer l'incident</button>
        `;

        showRightPane('pane-form');
    });

    // Charger les détails dans le panneau de droite
    function loadDetailView(incident) {
        modeAction = 'update';
        paneTitle.innerHTML = `<i class='fas fa-info-circle'></i> Détails de l'incident`;
        inlineConfirmArchive.classList.add('hidden');
        
        document.getElementById('inc-id').value = incident.id;
        document.getElementById('inc-date').value = incident.date;
        document.getElementById('inc-heure').value = incident.heure;
        document.getElementById('inc-type').value = incident.type;
        document.getElementById('inc-detail').value = incident.detail;
        document.getElementById('inc-solution').value = incident.solution;

        if (incident.status === 'validated') {
            // Lecture seule
            enableForm(false);
            actionButtons.innerHTML = `<p style="color:#27ae60; font-weight:bold; width:100%; text-align:right;"><i class="fas fa-lock"></i> Incident archivé en BDD</p>`;
        } else {
            // Modifiable (En attente)
            enableForm(true);
            actionButtons.innerHTML = `
                <button type="button" id="btn-trigger-archive" class="btn btn-warning"><i class="fas fa-database"></i> Archiver définitivement</button>
                <button type="submit" class="btn btn-success"><i class="fas fa-save"></i> Mettre à jour</button>
            `;

            // Action pour montrer l'encart d'archivage
            document.getElementById('btn-trigger-archive').addEventListener('click', () => {
                inlineConfirmArchive.classList.remove('hidden');
                actionButtons.classList.add('hidden'); // Cache temporairement les boutons d'update
            });
        }

        showRightPane('pane-form');
    }

    // Activer / Désactiver les champs du formulaire
    function enableForm(isEnabled) {
        const elements = form.querySelectorAll('input, select, textarea');
        elements.forEach(el => el.disabled = !isEnabled);
    }

    // Soumission du formulaire (Création ou Mise à jour locale)
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const formData = new FormData(form);
        formData.append('action', modeAction);

        fetch('../../../../api/gerant_incidents.php', {
            method: 'POST',
            body: formData
        })
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                showPopup(data.message, true);
                currentIncidentId = modeAction === 'update' ? currentIncidentId : null; // Garde la sélection si update
                loadIncidents(); 
                if(modeAction === 'create') showRightPane('pane-placeholder');
            } else {
                showPopup(data.message, false);
            }
        });
    });

    // --- LOGIQUE D'ARCHIVAGE (Validation en BDD) ---
    
    // Annuler l'archivage
    document.getElementById('btn-cancel-archive').addEventListener('click', () => {
        inlineConfirmArchive.classList.add('hidden');
        actionButtons.classList.remove('hidden'); // Réaffiche les boutons
    });

    // Confirmer l'archivage
    document.getElementById('btn-confirm-archive').addEventListener('click', () => {
        if (!currentIncidentId) return;

        fetch('../../../../api/valider_donnees.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ type: 'incident', id: currentIncidentId })
        })
        .then(res => res.json())
        .then(data => {
            if (data.status === 'success') {
                showPopup(data.message, true);
                loadIncidents();
                showRightPane('pane-placeholder'); // Retour à l'accueil
            } else {
                showPopup(data.message, false);
            }
        });
    });

    // Affichage des notifications Toast
    function showPopup(message, isSuccess) {
        popupMessage.textContent = message;
        popupFeedback.className = `popup ${isSuccess ? 'success' : 'error'}`;
        popupFeedback.classList.remove('hidden');
        setTimeout(() => popupFeedback.classList.add('hidden'), 3000); 
    }

    // Initialisation
    loadIncidents();
});