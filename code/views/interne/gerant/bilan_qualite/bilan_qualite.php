<?php
session_start();
if (!isset($_SESSION['user_id']) || $_SESSION['is_gerant'] != 1) {
    exit('Accès refusé');
}
$current_user_name = isset($_SESSION['user_name']) ? $_SESSION['user_name'] : '';
?>
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Bilan Qualité</title>
    <link rel="stylesheet" href="bilan_qualite_style.css">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css">
</head>
<body>
    <div class="master-detail-container">
        
        <div class="master-pane">
            <div class="master-header">
                <h3 style="margin:0; color:#1a365d;"><i class="fas fa-list"></i> Bilans Qualité</h3>
                <button id="btn-new" class="btn btn-primary"><i class="fas fa-plus"></i> Nouveau</button>
            </div>
            <div class="list-container" id="bilan-list">
                <div style="padding: 20px; text-align: center; color: #888;">Chargement...</div>
            </div>
        </div>

        <div class="detail-pane">
            <div id="empty-state" class="placeholder-content">
                <i class="fas fa-clipboard-check" style="font-size: 3em; margin-bottom: 15px; color:#bdc3c7;"></i>
                <p>Sélectionnez un bilan à gauche ou créez-en un nouveau.</p>
            </div>

            <form id="bilan-form" class="hidden">
                <input type="hidden" id="bil_id" name="bil_id">
                
                <div class="detail-header" style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 20px;">
                    <h2 id="form-title" style="margin:0; color:#1a365d;">Nouveau Bilan</h2>
                    <span id="form-status-badge" class="badge"></span>
                </div>

                <div class="form-row" style="display:flex; gap:15px;">
                    <div class="form-group" style="flex:1;">
                        <label for="date">Date de visite</label>
                        <input type="date" id="date" name="date" required>
                    </div>
                </div>

                <div class="form-row" style="display:flex; gap:15px;">
                    <div class="form-group" style="flex:1;">
                        <label for="nom_g">Gérant présent</label>
                        <input type="text" id="nom_g" name="nom_g" value="<?php echo htmlspecialchars($current_user_name); ?>" required>
                    </div>
                    <div class="form-group" style="flex:1;">
                        <label for="nom_dr">Représentant DR</label>
                        <input type="text" id="nom_dr" name="nom_dr" placeholder="Nom du représentant..." required>
                    </div>
                </div>

                <div class="form-group" style="flex:1; display:flex; flex-direction:column; height: 100%;">
                    <label for="contenu">Contenu du Bilan</label>
                    <textarea id="contenu" name="contenu" placeholder="Saisissez les observations avec la Direction Régionale..." required style="flex:1; resize:none;"></textarea>
                </div>

                <div class="form-actions" id="form-actions" style="display:flex; justify-content:flex-end; gap:10px; margin-top:20px; padding-top:15px; border-top:1px solid #eee;">
                    <button type="button" id="btn-save-draft" class="btn btn-warning"><i class="fas fa-save"></i> Enregistrer Brouillon</button>
                    <button type="submit" id="btn-submit-final" class="btn btn-success"><i class="fas fa-database"></i> Valider et Pousser</button>
                </div>
            </form>
        </div>
    </div>

    <div id="popup-feedback" class="popup hidden">
        <span id="popup-message"></span>
    </div>

    <script src="bilan_qualite_logic.js"></script>
</body>
</html>