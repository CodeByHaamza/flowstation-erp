<?php
declare(strict_types=1);

require __DIR__ . '/../../../../../src/bootstrap.php';
exiger_page('gerant');
?>
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <title>Gestion des Incidents</title>
    <link rel="stylesheet" href="incidents_style.css">
    <link rel="stylesheet" href="<?= racine() ?>commun.css">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css">
</head>
<body>

<div class="master-detail-container">
    
    <div class="master-pane">
        <div class="master-header">
            <h2 style="margin:0; color:#1a365d;">Fiches Incidents</h2>
            <button id="btn-creer-incident" class="btn btn-primary"><i class="fas fa-plus"></i> Nouveau</button>
        </div>
        
        <div class="table-container">
            <table class="incidents-table">
                <thead>
                    <tr>
                        <th>Date / Heure</th>
                        <th>Type</th>
                        <th>Statut</th>
                    </tr>
                </thead>
                <tbody id="incidents-tbody">
                    </tbody>
            </table>
        </div>
    </div>

    <div class="detail-pane">
        
        <div id="pane-placeholder" class="right-view active">
            <div class="placeholder-content">
                <i class="fas fa-file-alt" style="font-size: 3em; color: #bdc3c7; margin-bottom: 15px;"></i>
                <p>Sélectionnez un incident à gauche<br>ou créez-en un nouveau.</p>
            </div>
        </div>

        <div id="pane-form" class="right-view hidden">
            <div class="detail-header">
                <h3 id="pane-title" style="margin:0; color:#1a365d;"><i class='fas fa-info-circle'></i> Détails de l'incident</h3>
            </div>

            <form id="form-incident" style="margin-top: 20px;">
                <input type="hidden" id="inc-id" name="id">
                <div style="display:flex; gap:15px;">
                    <div class="form-group" style="flex:1;">
                        <label>Date</label>
                        <input type="date" id="inc-date" name="date" required>
                    </div>
                    <div class="form-group" style="flex:1;">
                        <label>Heure</label>
                        <input type="time" id="inc-heure" name="heure" required>
                    </div>
                </div>
                <div class="form-group">
                    <label>Type d'incident</label>
                    <select id="inc-type" name="type" required>
                        <option value="">-- Sélectionner --</option>
                        <option value="SECURITE">SECURITE</option>
                        <option value="STOCK">STOCK</option>
                        <option value="CLIENT">CLIENT</option>
                        <option value="INFORMATIQUE">INFORMATIQUE</option>
                        <option value="EQUIPEMENT">EQUIPEMENT</option>
                        <option value="INFRASTRUCTURE">INFRASTRUCTURE</option>
                        <option value="AUTRE">AUTRE</option>
                    </select>
                </div>
                <div class="form-group">
                    <label>Détail de l'incident</label>
                    <textarea id="inc-detail" name="detail" rows="4" required placeholder="Que s'est-il passé ?"></textarea>
                </div>
                <div class="form-group">
                    <label>Solution apportée</label>
                    <textarea id="inc-solution" name="solution" rows="4" required placeholder="Comment le problème a-t-il été résolu ?"></textarea>
                </div>
                
                <div class="form-actions" id="action-buttons" style="margin-top: 20px; display: flex; gap: 10px; justify-content: flex-end;">
                    </div>
            </form>

            <div id="inline-confirm-archive" class="hidden" style="margin-top: 20px; padding: 15px; background: #fff3e0; border: 2px solid #e67e22; border-radius: 8px; text-align: center;">
                <h4 style="color: #d35400; margin-top: 0;"><i class="fas fa-archive"></i> Archiver définitivement ?</h4>
                <p style="font-size: 0.9em; color: #555;">Cette fiche ne pourra plus être modifiée.</p>
                <div style="display: flex; justify-content: center; gap: 10px; margin-top: 15px;">
                    <button type="button" id="btn-cancel-archive" class="btn btn-secondary">Annuler</button>
                    <button type="button" id="btn-confirm-archive" class="btn btn-success"><i class="fas fa-check"></i> Oui, archiver</button>
                </div>
            </div>

        </div>
    </div>
</div>

<div id="popup-feedback" class="popup hidden">
    <p id="popup-message" style="margin:0; font-weight:bold;"></p>
</div>

<script src="<?= racine() ?>js/commun.js"></script>
<script src="incidents_logic.js"></script>
</body>
</html>
