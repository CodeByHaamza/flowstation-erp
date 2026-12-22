<?php
declare(strict_types=1);

require __DIR__ . '/../../../../../src/bootstrap.php';
exiger_page('gerant');
?>
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <title>Relevés de Transactions</title>
    <link rel="stylesheet" href="transactions_style.css">
    <link rel="stylesheet" href="<?= racine() ?>commun.css">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css">
</head>
<body>
    <div class="header-bar">
        <h2><i class="fas fa-chart-bar"></i> Relevés Journaliers</h2>
    </div>
    
    <div class="releves-list" id="releves-list">
        </div>

    <div id="modal-details" class="modal-overlay hidden">
        <div class="modal-box details-box">
            <div class="modal-header">
                <h3 id="details-title"><i class="fas fa-list-ul"></i> Détails du relevé</h3>
                <button class="btn-close-modal" onclick="closeDetails()">×</button>
            </div>
            <div class="transactions-list" id="details-list">
                </div>
        </div>
    </div>

    <div id="modal-confirm" class="modal-overlay hidden">
        <div class="modal-box confirm-box">
            <h3 style="color:#e67e22;"><i class="fas fa-exclamation-triangle"></i> Confirmation</h3>
            <p id="confirm-msg">Voulez-vous vraiment valider ce relevé ?</p>
            <div style="display:flex; justify-content:center; gap:15px; margin-top:20px;">
                <button class="btn-cancel" onclick="closeConfirm()">Annuler</button>
                <button class="btn-valider-action" onclick="executerValidation()">Oui, Valider</button>
            </div>
        </div>
    </div>

    <div id="modal-result" class="modal-overlay hidden">
        <div class="modal-box confirm-box">
            <h3 id="result-title">Résultat</h3>
            <p id="result-message"></p>
            <div style="display:flex; justify-content:center; margin-top:20px;">
                <button class="btn-valider-action" onclick="closeResult()">OK</button>
            </div>
        </div>
    </div>
    
    <script src="<?= racine() ?>js/commun.js"></script>
    <script src="transactions_logic.js"></script>
</body>
</html>
