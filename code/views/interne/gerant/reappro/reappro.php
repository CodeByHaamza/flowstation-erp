<?php
declare(strict_types=1);

require __DIR__ . '/../../../../../src/bootstrap.php';
exiger_page('gerant');
?>
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <title>Gérant - Réapprovisionnement</title>
    <link rel="stylesheet" href="reappro_style.css">
    <link rel="stylesheet" href="<?= racine() ?>commun.css">
</head>
<body>

    <div class="master-detail-container">
        
        <div class="master-pane">
            <div class="master-header">
                <h2 style="margin:0; color:#1a365d; font-size:1.15em;">Commandes</h2>
                <button class="btn-create" onclick="openCreateView()">+ Nouveau</button>
            </div>
            
            <div style="display:flex; gap:6px; flex-wrap:wrap; padding:8px; background:#d6eaf8; border-radius:5px; margin-bottom:8px; align-items:center;">
                <select id="filter-etat" onchange="applyFilters()" style="padding:5px; border-radius:4px; border:1px solid #aed6f1; font-size:0.85em; color:#1a365d;">
                    <option value="">Tous les états</option>
                    <option value="actif">Actif</option>
                    <option value="a_venir">À venir</option>
                    <option value="inactif">Inactif</option>
                    <option value="termine">Terminé</option>
                </select>
                <input type="date" id="filter-date-from" onchange="applyFilters()" title="À partir du" style="padding:5px; border-radius:4px; border:1px solid #aed6f1; font-size:0.85em;">
                <input type="date" id="filter-date-to" onchange="applyFilters()" title="Jusqu'au" style="padding:5px; border-radius:4px; border:1px solid #aed6f1; font-size:0.85em;">
                <input type="text" id="filter-produit" oninput="applyFilters()" placeholder="🔍 Produit / Carburant" style="padding:5px; border-radius:4px; border:1px solid #aed6f1; font-size:0.85em; flex:1; min-width:100px;">
                <button onclick="resetFilters()" style="padding:5px 10px; background:#e74c3c; color:white; border:none; border-radius:4px; cursor:pointer; font-weight:bold;" title="Réinitialiser les filtres">✕</button>
            </div>

            <div class="table-container">
                <table class="reappro-table">
                    <thead>
                        <tr>
                            <th>Nom</th>
                            <th>Etat</th>
                            <th>Date</th>
                        </tr>
                    </thead>
                    <tbody id="list-tbody">
                        </tbody>
                </table>
            </div>
        </div>

        <div class="detail-pane">
            
            <div id="pane-placeholder" class="right-view active">
                <div class="placeholder-content">
                    <p>Sélectionnez un réapprovisionnement à gauche<br>ou créez-en un nouveau.</p>
                </div>
            </div>

            <div id="pane-detail" class="right-view hidden">
                <div class="detail-header">
                    <h3 id="detail-title" style="margin:0; color:#1a365d;">Réapro X</h3>
                </div>

                <div class="detail-actions-top">
                    <button id="btn-annuler" class="btn-annuler" onclick="askCancelReappro()">Désactiver / Annuler la date</button>                
                </div>
                
                <div class="date-box-container" style="display: flex; gap: 20px; align-items: flex-end; margin-bottom: 20px; background: #f8f9fa; padding: 15px; border-radius: 8px; border: 1px solid #e0e0e0;">
                    <div style="flex: 1;">
                        <label style="display: block; font-weight: bold; color: #2c3e50; margin-bottom: 8px;">📅 Date prévue :</label>
                        <input type="date" id="detail-date-input" style="width: 100%; padding: 10px; border: 1px solid #bdc3c7; border-radius: 5px; font-size: 1em; box-sizing: border-box; outline: none; transition: border 0.3s;">
                    </div>
                    <div style="flex: 1;">
                        <label style="display: block; font-weight: bold; color: #2c3e50; margin-bottom: 8px;">⏱️ Récurrence (jours) :</label>
                        <input type="number" id="detail-interval-input" placeholder="Ex: 7 (Optionnel)" min="1" style="width: 100%; padding: 10px; border: 1px solid #bdc3c7; border-radius: 5px; font-size: 1em; box-sizing: border-box; outline: none; transition: border 0.3s;">
                    </div>
                </div>

                <div class="detail-items-container">
                    <div class="detail-list" id="detail-items-list">
                        </div>
                </div>

                <div class="bottom-action">
                    <button id="btn-valider-detail" class="btn-valider" onclick="saveDetails()">Valider les changements</button>
                </div>
            </div>

            <div id="pane-create" class="right-view hidden">
                <div class="detail-header">
                    <h3 style="margin:0; color:#1a365d;">Nouveau Réapprovisionnement</h3>
                </div>

                <div class="create-search-box">
                    <input type="text" id="search-product" placeholder="Rechercher un produit 🔍" onkeyup="filterProducts()">
                </div>

                <div class="create-lists-container">
                    <div class="list-half">
                        <h4 style="margin:5px 0; color:#2c3e50; text-align:center;">Catalogue</h4>
                        <div class="create-list-left" id="create-all-products"></div>
                    </div>
                    
                    <div class="list-half">
                        <h4 style="margin:5px 0; color:#2c3e50; text-align:center;">Sélection</h4>
                        <div class="create-list-right" id="create-selected-products">
                            <div class="empty-msg">Cochez des produits.</div>
                        </div>
                    </div>
                </div>
                
                <div class="create-actions">
                    <button class="btn-attente" onclick="saveNewReappro()">Mettre en attente (Sans date)</button>
                    <button class="btn-programmer" onclick="openDateModal()">Programmer une date</button>
                </div>
            </div>

        </div>
    </div>

    <div id="modal-msg" class="modal-overlay hidden">
        <div class="modal-box">
            <button class="btn-close" onclick="closeModals()">×</button>
            <div id="modal-content" class="modal-content-msg"></div>
            <button class="btn-ok-blue" onclick="closeModals()">OK</button>
        </div>
    </div>

    <div id="modal-date" class="modal-overlay hidden">
        <div class="modal-box" style="text-align: left; padding: 25px;">
            <button class="btn-close" onclick="closeModals()">×</button>
            
            <label style="display: block; font-weight: bold; color: #2c3e50; margin-bottom: 8px;">📅 Date prévue :</label>
            <input type="date" id="input-date-program" style="width: 100%; padding: 10px; border: 1px solid #bdc3c7; border-radius: 5px; font-size: 1em; box-sizing: border-box; outline: none; margin-bottom: 20px;">
            
            <label style="display: block; font-weight: bold; color: #2c3e50; margin-bottom: 8px;">⏱️ Récurrence (en jours) :</label>
            <input type="number" id="input-interval-program" placeholder="Ex: 7 (Optionnel)" min="1" style="width: 100%; padding: 10px; border: 1px solid #bdc3c7; border-radius: 5px; font-size: 1em; box-sizing: border-box; outline: none;">
            
            <button class="btn-valider" style="margin-top:25px; width:100%;" onclick="confirmDate()">Valider</button>
        </div>
    </div>

    <div id="modal-confirm-cancel-rea" class="modal-overlay hidden" style="z-index: 3000;">
        <div class="modal-box" style="text-align: center; max-width: 400px; padding: 30px; border: 4px solid #c0392b; border-radius: 15px; background: white;">
            <i class="fas fa-exclamation-triangle" style="font-size: 3em; color: #e67e22; margin-bottom: 15px;"></i>
            <h3 style="margin-top: 0; color: #2c3e50; font-size: 1.5em;">Désactiver le réappro ?</h3>
            <p style="color: #7f8c8d; font-size: 1.1em;">Ce réapprovisionnement passera en inactif et la date ainsi que la récurrence seront effacées.</p>
            <div style="display:flex; gap:15px; justify-content:center; margin-top:20px;">
                <button onclick="confirmCancelReappro()" style="background: #c0392b; color: white; padding: 10px 30px; border:none; border-radius: 5px; font-weight: bold; cursor: pointer; font-size: 1.1em;">OUI</button>
                <button onclick="closeCancelReapproModal()" style="background: #95a5a6; color: white; padding: 10px 30px; border:none; border-radius: 5px; font-weight: bold; cursor: pointer; font-size: 1.1em;">NON</button>
            </div>
        </div>
    </div>

    <script src="<?= racine() ?>js/commun.js"></script>
    <script src="reappro_logic.js"></script>
</body>
</html>
