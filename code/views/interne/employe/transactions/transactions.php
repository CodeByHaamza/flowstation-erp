<?php
session_start();
$is_gerant = isset($_SESSION['is_gerant']) && $_SESSION['is_gerant'] == 1;
?>
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <title>Transactions du Jour</title>
    <link rel="stylesheet" href="transactions_style.css">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css">
    <script>const IS_GERANT = <?php echo $is_gerant ? 'true' : 'false'; ?>;</script>
    <style>
        .btn-valider-bdd { background: #27ae60; color: white; border: none; padding: 5px 10px; cursor: pointer; border-radius: 4px; font-size: 12px;}
        .btn-valider-bdd:disabled { background: #6c757d; cursor: not-allowed; }
        .action-zone { margin-top: 10px; text-align: right; border-top: 1px solid #eee; padding-top: 5px; }
        
        /* Modals pour Validation */
        .modal-valid { position: fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.5); display:flex; justify-content:center; align-items:center; z-index: 3000; }
        .modal-valid.hidden { display: none; }
        .modal-valid-box { background: white; padding: 20px; border-radius: 8px; text-align: center; max-width: 300px; }
        .btn-confirm { background: #28a745; color: white; padding: 8px 15px; border:none; border-radius:4px; margin: 5px; cursor:pointer;}
        .btn-cancel { background: #dc3545; color: white; padding: 8px 15px; border:none; border-radius:4px; margin: 5px; cursor:pointer;}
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

    <div id="modal-confirm" class="modal-valid hidden">
        <div class="modal-valid-box">
            <h3 style="color:#e67e22;"><i class="fas fa-question-circle"></i> Archiver ?</h3>
            <p>Voulez-vous valider et archiver cette transaction dans la BDD ?</p>
            <button class="btn-cancel" onclick="fermerConfirm()">Non</button>
            <button class="btn-confirm" onclick="executerValidationTx()">Oui, valider</button>
        </div>
    </div>
    
    <div id="modal-result" class="modal-valid hidden">
        <div class="modal-valid-box">
            <h3 id="result-title">Résultat</h3>
            <p id="result-message"></p>
            <button class="btn-confirm" onclick="fermerResult()">OK</button>
        </div>
    </div>

    <script src="transactions_logic.js"></script>
</body>
</html>