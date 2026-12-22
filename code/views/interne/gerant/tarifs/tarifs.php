<?php
declare(strict_types=1);

require __DIR__ . '/../../../../../src/bootstrap.php';
exiger_page('gerant');
?>
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <title>Gérant - Inventaire</title>
    <link rel="stylesheet" href="tarifs_style.css">
    <link rel="stylesheet" href="<?= racine() ?>commun.css">
</head>
<body>

    <div class="container">
        <div id="section-inventaire" class="section active">
            <input type="text" id="search-tarif" placeholder="Rechercher un produit ou une énergie 🔍" onkeyup="filterTarifs()">
            
            <div class="list-container" id="list-items">
            </div>
            <button class="btn-add" onclick="openModalAdd()">Ajouter un nouveau produit <span class="plus-icon">+</span></button>
        </div>
    </div>

    <div id="modal-edit" class="modal-overlay hidden">
        <div class="modal-box">
            <button class="btn-close" onclick="closeModals()">×</button>
            <h3 style="margin-top:0;">Modifier le tarif</h3>
            <div class="modal-row"><span>Produit :</span> <strong id="edit-name"></strong></div>
            <div class="modal-row"><span>Ancien prix :</span><div class="fake-input" id="edit-old-price"></div></div>
            <div class="modal-row">
                <span>Nouveau prix :</span>
                <div class="input-euro"><input type="number" id="edit-new-price" step="0.01"><span>€</span></div>
            </div>
            <div class="modal-row" id="row-min-livrable" style="display:none;">
                <span>Min. livrable :</span>
                <div class="input-euro"><input type="number" id="edit-min-livrable" step="0.1" min="0"><span>L</span></div>
            </div>
            <div class="modal-row" id="row-stock" style="display:none;">
                <span>Stock actuel :</span>
                <div class="fake-input" id="edit-stock"></div>
            </div>
            <button class="btn-save" style="margin-top: 20px; width: 100%;" onclick="savePrice()">Valider</button>
        </div>
    </div>

    <div id="modal-add" class="modal-overlay hidden">
        <div class="modal-box">
            <button class="btn-close" onclick="closeModals()">×</button>
            <h3 style="margin-top:0;">Ajouter un nouveau produit</h3>
            <div class="modal-row"><span>Nom :</span> <input type="text" id="add-nom"></div>
            <div class="modal-row">
                <span>Prix :</span> 
                <div class="input-euro"><input type="number" id="add-prix" step="0.01"><span>€</span></div>
            </div>
            <div class="modal-row"><span>Code :</span> <input type="text" id="add-code" placeholder="Auto si vide" maxlength="4"></div>
            <div class="modal-row"><span>Emoji :</span> <input type="text" id="add-emoji" placeholder="📦 (Optionnel)" maxlength="2"></div>
            <button class="btn-save" style="margin-top: 20px; width: 100%;" onclick="saveProduct()">Valider</button>
        </div>
    </div>

    <div id="modal-error" class="modal-overlay hidden" style="z-index: 2000;">
        <div class="modal-box error-box">
            <button class="btn-close" onclick="closeModals()">×</button>
            <p><strong>⚠️ <span id="error-msg">Valeur entrée interdite !</span></strong></p>
            <button class="btn-ok-blue" onclick="closeModals()">OK</button>
        </div>
    </div>

    <div id="modal-success" class="modal-overlay hidden" style="z-index: 2000;">
        <div class="modal-box success-box">
            <button class="btn-close" onclick="closeModals()">×</button>
            <p><strong>✔ <span id="success-msg">Valeur modifiée avec succès !</span></strong></p>
            <button class="btn-ok-blue" onclick="closeModals()">OK</button>
        </div>
    </div>

    <div id="modal-confirm-prix" class="modal-overlay hidden" style="z-index: 3000;">
        <div class="modal-box" style="text-align: center; max-width: 400px; padding: 30px; border: 4px solid #f39c12; border-radius: 15px; background: white;">
            <i class="fas fa-tags" style="font-size: 3em; color: #f39c12; margin-bottom: 15px;"></i>
            <h3 style="margin-top: 0; color: #2c3e50; font-size: 1.5em;">Modifier le tarif ?</h3>
            <p style="color: #7f8c8d; font-size: 1.1em;">Les modifications s'appliqueront immédiatement aux bornes et en caisse.</p>
            <div style="display:flex; gap:15px; justify-content:center; margin-top:20px;">
                <button onclick="confirmSavePrice()" style="background: #27ae60; color: white; padding: 10px 30px; border:none; border-radius: 5px; font-weight: bold; cursor: pointer; font-size: 1.1em;">OUI</button>
                <button onclick="cancelSavePrice()" style="background: #95a5a6; color: white; padding: 10px 30px; border:none; border-radius: 5px; font-weight: bold; cursor: pointer; font-size: 1.1em;">NON</button>
            </div>
        </div>
    </div>

    <script src="<?= racine() ?>js/commun.js"></script>
    <script src="tarifs_logic.js"></script>
</body>
</html>
