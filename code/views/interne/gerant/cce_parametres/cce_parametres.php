<?php
declare(strict_types=1);

require __DIR__ . '/../../../../../src/bootstrap.php';
exiger_page('gerant');
?>
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <title>Gérant - Paramètres CCE</title>
    <link rel="stylesheet" href="../tarifs/tarifs_style.css">
    <link rel="stylesheet" href="<?= racine() ?>commun.css">
</head>
<body>

    <div class="container">
        <div id="section-cce" class="section active">
            <div class="cce-top">
                <label>Minimum à créditer :</label>
                <div class="input-euro">
                    <input type="number" id="min-crediter" value="10">
                    <span>€</span>
                </div>
                <button class="btn-valider-small" onclick="saveMinCrediter()">Appliquer</button>
            </div>
            
            <hr>
            
            <h4 style="margin: 5px 0 10px 0; color: #2c3e50;">Paliers Bonus CCE</h4>
            <div class="list-container" id="list-bonus" style="height: 180px;">
            </div>
            
            <div class="cce-actions">
                <button class="btn-add-bonus" onclick="addBonusRow()">+ Ajouter un palier</button>
                <button id="btn-recover-bonus" class="btn-save" style="background-color: #f39c12;" onclick="openRecoverModal()" disabled>Récupérer un palier</button>
                <button class="btn-save" onclick="saveBonus()">Valider les modifications</button>            
            </div>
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

    <div id="modal-confirm-tranche" class="modal-overlay hidden" style="z-index: 3000;">
        <div class="modal-box" style="text-align: center; max-width: 400px; padding: 30px; border: 4px solid #c0392b; border-radius: 15px; background: white;">
            <i class="fas fa-exclamation-triangle" style="font-size: 3em; color: #e67e22; margin-bottom: 15px;"></i>
            <h3 style="margin-top: 0; color: #2c3e50; font-size: 1.5em;">Retirer le palier ?</h3>
            <p style="color: #7f8c8d; font-size: 1.1em;">Êtes-vous sûr de vouloir retirer ce palier de bonus ?</p>
            <div style="display:flex; gap:15px; justify-content:center; margin-top:20px;">
                <button onclick="confirmRemoveTranche()" style="background: #c0392b; color: white; padding: 10px 30px; border:none; border-radius: 5px; font-weight: bold; cursor: pointer; font-size: 1.1em;">OUI</button>
                <button onclick="cancelRemoveTranche()" style="background: #95a5a6; color: white; padding: 10px 30px; border:none; border-radius: 5px; font-weight: bold; cursor: pointer; font-size: 1.1em;">NON</button>
            </div>
        </div>
    </div>

    <div id="modal-recover" class="modal-overlay hidden" style="z-index: 2500;">
        <div class="modal-box" style="max-width: 400px; padding: 25px; background: white; border-radius: 10px;">
            <button class="btn-close" onclick="closeModals()">×</button>
            <h3 style="margin-top: 0; color: #2c3e50; font-size: 1.3em;">Paliers retirés</h3>
            <p style="color: #7f8c8d; font-size: 0.9em;">Cliquez sur <span style="color:#2ecc71; font-weight:bold;">+</span> pour remettre un palier.</p>
            
            <div id="list-deleted-bonus" style="max-height: 250px; overflow-y: auto; text-align: left; margin-top: 15px; margin-bottom: 20px;">
                </div>
            
            <div style="text-align: center;">
                <button class="btn-ok-blue" onclick="closeModals()">Fermer</button>
            </div>
        </div>
    </div>

    <script src="<?= racine() ?>js/commun.js"></script>
    <script src="cce_parametres_logic.js"></script>
</body>
</html>
