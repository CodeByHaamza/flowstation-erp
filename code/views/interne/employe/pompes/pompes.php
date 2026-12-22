<?php
declare(strict_types=1);

require __DIR__ . '/../../../../../src/bootstrap.php';
exiger_page('employe');
?>
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <title>Consulter Pompes</title>
    <link rel="stylesheet" href="pompes_style.css">
    <link rel="stylesheet" href="<?= racine() ?>commun.css">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css">
</head>
<body>
    
    <div class="pompe-dashboard">
        
        <div class="gauges-section" id="gauges-container">
            <div style="text-align:center; width:100%; color:#1a365d;">Chargement des stocks...</div>
        </div>

        <div class="dashboard-body">
            
            <div class="main-info-section">
                
                <div class="detail-header">
                    <h2 id="detail-titre">Borne --</h2>
                    <button id="btn-toggle-etat" class="btn-action-unique" onclick="toggleEtatPompe()"></button>
                    <button id="btn-envoyer-caisse" class="btn-action-unique" style="display:none; background-color:#3498db;" onclick="envoyerEnCaisse()"><i class="fas fa-share-square"></i> Envoyer en caisse</button>
                </div>

                <div class="info-box disabled-box" id="box-elec">
                    <h3><i class="fas fa-bolt"></i> Informations Électriques</h3>
                    <div class="info-line"><span>Prix :</span><span id="e-prix" class="val">--</span></div>
                    <div class="info-line"><span>Temps restant :</span><span id="e-temps" class="val">--</span></div>
                    <div class="info-line"><span>Quantité demandée :</span><span id="e-qtedem" class="val">--</span></div>
                    <div class="info-line"><span>Quantité Restante :</span><span id="e-qterest" class="val">--</span></div>
                    <div class="info-line" style="font-weight: bold; border-top: 2px solid #ecf0f1; padding-top: 4px;">
                        <span>Total à payer :</span><span id="e-total" class="val" style="color: #27ae60;">--</span>
                    </div>
                </div>

                <div class="info-box disabled-box" id="box-carb">
                    <h3><i class="fas fa-gas-pump"></i> Informations Carburant</h3>
                    <div class="info-line"><span>Type de carburant :</span><span id="c-type" class="val" style="color:#e67e22;">--</span></div>
                    <div class="info-line"><span>Prix au litre :</span><span id="c-prix" class="val">--</span></div>
                    <div class="info-line"><span>Min. livrable :</span><span id="c-min-livrable" class="val">--</span></div>
                    <div class="info-line"><span>Quantité servie :</span><span id="c-qte" class="val">--</span></div>
                    <div class="info-line" style="font-weight: bold; border-top: 2px solid #ecf0f1; padding-top: 4px;">
                        <span>Total à payer :</span><span id="c-total" class="val" style="color: #27ae60;">--</span>
                    </div>
                </div>

                <div class="simulation-tools">
                    <button class="btn-simu red" onclick="simulerPanne()"><i class="fas fa-exclamation-triangle"></i> Simuler une panne</button>
                    <button class="btn-simu blue" onclick="simulerClient()"><i class="fas fa-user"></i> Simuler un client</button>
                </div>

            </div>

            <div class="pump-list" id="pump-list-container">
                </div>

        </div>

    </div>

    <div id="modal-panne" class="modal-overlay hidden">
        <div class="modal-box shadow-red">
            <button class="btn-close-modal" onclick="closeModals()">×</button>
            <div class="alert-banner red-bg">
                <i class="fas fa-exclamation-triangle"></i> La <span id="nom-panne"></span> s'est désactivée !
            </div>
            <button class="btn-modal-action" onclick="voirDetailsPanne()">Consulter les détails</button>
        </div>
    </div>
<div id="modal-confirm-eteindre" class="modal-overlay hidden" style="z-index: 3000;">
        <div class="modal-box" style="text-align: center; max-width: 400px; padding: 30px; border: 4px solid #c0392b; border-radius: 15px; background: white;">
            <i class="fas fa-power-off" style="font-size: 3em; color: #c0392b; margin-bottom: 15px;"></i>
            <h3 style="margin-top: 0; color: #2c3e50; font-size: 1.5em;">Éteindre la borne ?</h3>
            <p style="color: #7f8c8d; font-size: 1.1em;">La borne sera désactivée et indisponible pour les clients.</p>
            <div style="display:flex; gap:15px; justify-content:center; margin-top:20px;">
                <button onclick="confirmEteindreBorne()" style="background: #c0392b; color: white; padding: 10px 30px; border:none; border-radius: 5px; font-weight: bold; cursor: pointer; font-size: 1.1em;">OUI</button>
                <button onclick="cancelEteindreBorne()" style="background: #95a5a6; color: white; padding: 10px 30px; border:none; border-radius: 5px; font-weight: bold; cursor: pointer; font-size: 1.1em;">NON</button>
            </div>
        </div>
    </div>
    <script src="<?= racine() ?>js/commun.js"></script>
    <script src="pompes_logic.js"></script>
</body>
</html>
