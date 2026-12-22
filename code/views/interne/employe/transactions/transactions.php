<?php
declare(strict_types=1);

require __DIR__ . '/../../../../../src/bootstrap.php';
exiger_page('employe');
?>
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <title>Transactions du Jour</title>
    <link rel="stylesheet" href="transactions_style.css">
    <link rel="stylesheet" href="<?= racine() ?>commun.css">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css">
    <style>
        .btn-valider-bdd { background: #27ae60; color: white; border: none; padding: 5px 10px; cursor: pointer; border-radius: 4px; font-size: 12px;}
        .btn-valider-bdd:disabled { background: #6c757d; cursor: not-allowed; }
        .action-zone { margin-top: 10px; text-align: right; border-top: 1px solid #eee; padding-top: 5px; }
        
        /* Modals pour Validation */
    </style>
</head>
<body>

    <div class="header-bar">
        <h2 style="margin:0; color:#1a365d;">Transactions d'aujourd'hui</h2>
        <button class="btn-filter" onclick="openFilters()"><i class="fas fa-filter"></i> Filtres</button>
    </div>

    <div class="transactions-list" id="trans-list"></div>

    <div id="modal-filters" class="modal-overlay hidden">
        <div class="modal-box">
            <div class="modal-header">
                <h3 style="margin:0; color:#1a365d;">Filtres</h3>
                <button class="btn-close-modal" onclick="closeFilters()">×</button>
            </div>
            
            <div class="form-group">
                <label>Heure entre :</label>
                <div style="display:flex; gap:10px;">
                    <input type="time" id="f-heure-min"> et <input type="time" id="f-heure-max">
                </div>
            </div>

            <div class="form-group">
                <label>Montant (€) entre :</label>
                <div style="display:flex; gap:10px;">
                    <input type="number" id="f-montant-min" placeholder="Min" style="width:100%;"> 
                    <input type="number" id="f-montant-max" placeholder="Max" style="width:100%;">
                </div>
            </div>

            <div class="form-group">
                <label>Type de paiement :</label>
                <select id="f-type">
                    <option value="">Tous</option>
                    <option value="CB">Carte Bancaire (CB)</option>
                    <option value="CCE">Carte Pro (CCE)</option>
                    <option value="ESPECE">Espèces</option>
                    <option value="MIXTE">Mixte</option>
                </select>
            </div>

            <div class="form-group">
                <label for="f-caisse">Numéro de Caisse :</label>
                <input type="number" id="f-caisse" placeholder="Ex: 1">
            </div>

            <div class="form-group">
                <label for="f-pompe">Numéro de Borne :</label>
                <input type="number" id="f-pompe" placeholder="Ex: 3">
            </div>

            <button class="btn-search" onclick="applyFilters()"><i class="fas fa-search"></i> Rechercher</button>
        </div>
    </div>

    <script src="<?= racine() ?>js/commun.js"></script>
    <script src="transactions_logic.js"></script>
</body>
</html>
