<?php
declare(strict_types=1);

require __DIR__ . '/../../../../../src/bootstrap.php';
exiger_page('gerant');
?>
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <title>Envoi Documents</title>
    <link rel="stylesheet" href="documents_style.css">
    <link rel="stylesheet" href="<?= racine() ?>commun.css">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css">
</head>
<body>
    <div class="main-header">Documents à envoyer à la direction régionale</div>

    <div class="layout-container">
        <div class="list-panel" style="flex: 1.2;">
            <div class="file-list-box" id="file-list-container">
                <div style="text-align:center; padding:20px; color:#7f8c8d;">Aucun document importé.</div>
            </div>
            <button class="btn-import" id="btn-import">Importer nouveau document</button>
            <input type="file" id="file-input" multiple style="display:none;">
        </div>

        <div class="action-panel">
            <button class="btn-send" onclick="sendMail('direction.regionale@station4e.fr')">Envoyer Direction<br>Régionale</button>
            <button class="btn-send" onclick="sendMail('assistant.direction@station4e.fr')">Envoyer Assistant<br>Direction Régionale</button>
        </div>

        <div class="content-panel">
            <div class="content-header">Document sélectionné</div>
            <div class="content-body">
                <input type="text" id="mail-subject" class="mail-input" placeholder="Sujet de l'envoi (Obligatoire)" required>
                <textarea id="mail-message" class="mail-textarea" placeholder="Rédigez votre message ici..." required></textarea>
            </div>
        </div>
    </div>

    <div id="popup-feedback" class="popup hidden">
        <p id="popup-message" style="margin:0; font-weight:bold;"></p>
    </div>

    <script src="<?= racine() ?>js/commun.js"></script>
    <script src="envoyer_logic.js"></script>
</body>
</html>
