<?php
declare(strict_types=1);

require __DIR__ . '/../../../../../src/bootstrap.php';
exiger_page('employe');
?>
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <title>Gestion CCE</title>
    <link rel="stylesheet" href="gestion_cce_style.css">
    <link rel="stylesheet" href="<?= racine() ?>commun.css">
</head>
<body>

    <div class="container">
        <div class="tabs">
            <button class="tab-btn active" onclick="switchTab('creation')">Créer une CCE</button>
            <button class="tab-btn" onclick="switchTab('reedition')">Rééditer une CCE</button>
            <button class="tab-btn" onclick="switchTab('consultation')">Consulter une CCE</button>
        </div>

        <div id="form-creation" class="form-section active">
            <div class="form-box">
                <div class="input-group"><label>Nom :</label><input type="text" id="c-nom"></div>
                <div class="input-group"><label>Prénom :</label><input type="text" id="c-prenom"></div>
                <div class="input-group"><label>E-mail :</label><input type="email" id="c-email"></div>
                <div class="input-group"><label>Numéro :</label><input type="tel" id="c-tel" placeholder="Ex: 0612345678" maxlength="10"></div>
                <button class="btn-valider" onclick="validerCreation()">Valider la Création</button>
            </div>
        </div>

        <div id="form-reedition" class="form-section hidden">
            <div class="form-box">
                <div class="input-group"><label>Nom :</label><input type="text" id="r-nom"></div>
                <div class="input-group"><label>Prénom :</label><input type="text" id="r-prenom"></div>
                <div class="input-group"><label>E-mail :</label><input type="email" id="r-email"></div>
                <div class="input-group"><label>Numéro :</label><input type="tel" id="r-tel" placeholder="Ex: 0612345678" maxlength="10"></div>
                <button class="btn-valider" onclick="validerRecherche()">Rechercher le client</button>
            </div>
        </div>

        <div id="form-consultation" class="form-section hidden">
            <div class="form-box">
                <div class="input-group"><label>ID Carte CCE :</label><input type="text" id="cons-id" placeholder="Ex: 42"></div>
                <button class="btn-valider" onclick="validerConsultation()">Consulter</button>
            </div>
            <div id="cons-result" style="display:none; margin-top:15px;">
                <div style="background:#eaf4fb; border-radius:8px; padding:12px; margin-bottom:10px;">
                    <div style="font-size:1.1em; font-weight:bold; color:#1a365d;" id="cons-nom"></div>
                    <div style="margin-top:6px; display:flex; gap:20px; flex-wrap:wrap;">
                        <div><span style="color:#7f8c8d; font-size:0.85em;">Solde actuel</span><br><span style="font-size:1.4em; font-weight:bold; color:#27ae60;" id="cons-solde"></span></div>
                        <div><span style="color:#7f8c8d; font-size:0.85em;">Dernier rechargement</span><br><span style="font-weight:bold; color:#2c3e50;" id="cons-last-apport"></span></div>
                    </div>
                </div>
                <div style="font-weight:bold; color:#1a365d; margin-bottom:6px;">Transactions avec cette carte :</div>
                <div id="cons-transactions" style="max-height:250px; overflow-y:auto; border:1px solid #aed6f1; border-radius:6px; background:#fff;"></div>
            </div>
            <div id="cons-error" style="display:none; color:#c0392b; margin-top:10px; font-weight:bold;"></div>
        </div>
    </div>

    <div id="modal-overlay" class="modal-overlay hidden">
        <div id="modal-box" class="modal-box">
            <button class="btn-close" onclick="closeModal()">×</button>
            <div id="modal-content" class="modal-content"></div>
            <button id="modal-btn-action" class="btn-ok">OK</button>
        </div>
    </div>

    <script src="<?= racine() ?>js/commun.js"></script>
    <script src="gestion_cce_logic.js"></script>
</body>
</html>
