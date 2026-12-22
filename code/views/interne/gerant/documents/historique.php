<?php
declare(strict_types=1);

require __DIR__ . '/../../../../../src/bootstrap.php';
exiger_page('gerant');
?>
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <title>Historique Documents</title>
    <link rel="stylesheet" href="documents_style.css">
    <link rel="stylesheet" href="<?= racine() ?>commun.css">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css">
</head>
<body>
    <div class="main-header">Historique Documents de Gestion</div>

    <div class="layout-container">
        <div class="list-panel">
            <div class="sub-header">Documents envoyés</div>
            <div class="file-list-box" id="sent-list" style="margin-bottom: 20px;"></div>

            <div class="sub-header">Documents reçus</div>
            <div class="file-list-box" id="received-list"></div>
        </div>

        <div class="content-panel">
            <div class="content-header">Document sélectionné</div>
            <div class="content-body" id="read-pane" style="display:none;">
                <div class="read-info">
                    <span id="read-title">Document n°... : ...</span>
                    <span id="read-date">Date : ...</span>
                </div>
                
                <div class="read-message" id="read-message"></div>
                
                <div class="attachments-zone" id="read-attachments-zone" style="display:none;">
                    <strong style="font-size:13px; display:block; margin-bottom:10px;">Pièces jointes :</strong>
                    <div id="read-attachments"></div>
                </div>
            </div>
            <div class="content-body" id="empty-pane" style="align-items:center; justify-content:center; color:#7f8c8d;">
                Sélectionnez un document à gauche pour l'afficher.
            </div>
        </div>
    </div>

    <script src="<?= racine() ?>js/commun.js"></script>
    <script src="historique_logic.js"></script>
</body>
</html>
