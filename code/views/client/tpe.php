<?php
declare(strict_types=1);

require __DIR__ . '/../../../src/bootstrap.php';
exiger_page('employe');
?>
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <title>TPE - Station 4E</title>
    <link rel="stylesheet" href="tpe_style.css">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css">
</head>
<body>

    <a href="../../index.php" class="back-link">⬅ Retour Menu ERP</a>

    <div class="interface-container">
        
        <div class="sig-panel">
            
            <div class="control-card mode-caisse">
                <h3>🛒 Encaisser Achat</h3>
                <div class="input-group">
                    <label>Montant de la commande :</label>
                    <input type="number" id="montant-sig" value="45.50" step="0.50" class="digital-display">
                    <span class="unit">€</span>
                </div>
                <button class="btn-sig" style="background:#3498db;" onclick="demarrerPaiementCaisse()">
                    Payer (CB ou CCE)
                </button>
            </div>

            <div class="control-card mode-automate" style="border-left-color: #27ae60;">
                <h3>💳 Recharger CCE</h3>
                <div class="input-group">
                    <label>Montant à créditer :</label>
                    <input type="number" id="montant-recharge" value="50" step="5" class="digital-display">
                    <span class="unit">€</span>
                </div>
                <button class="btn-sig" style="background:#27ae60;" onclick="preparerRechargeCCE()">
                    Activer Recharge CCE
                </button>
            </div>

            <div class="control-card mode-automate">
                <h3>⛽ Automate 24/24</h3>
                <p style="font-size:0.85em; color:#666;">Pré-autorisation pompe.</p>
                <div class="input-group">
                    <label for="carburant">Carburant :</label>
                    <select id="carburant" class="digital-display" style="font-size:1em;"></select>
                </div>
                <button class="btn-sig" style="background:#9b59b6;" onclick="activerModeAutomate()">
                    1. Activer Pompe
                </button>
                <hr style="border:0; border-top:1px dashed #ccc; margin:15px 0;">
                <div class="input-group">
                    <label>Volume délivré :</label>
                    <input type="number" id="litres-pris" value="20" class="digital-display">
                    <span class="unit">L</span>
                </div>
                <button class="btn-sig" style="background:#9b59b6;" onclick="envoyerMontantFinal()">
                    2. Fin du plein
                </button>
            </div>
        </div>

        <div class="tpe-section">
            <div class="tpe-case">
                <div class="brand">INGENICO 4E</div>
                <div class="screen">
                    <div id="screen-content">EN ATTENTE...</div>
                </div>

                <div class="keypad">
                    <button onclick="pressKey(1)">1</button>
                    <button onclick="pressKey(2)">2</button>
                    <button onclick="pressKey(3)">3</button>
                    <button onclick="pressKey(4)">4</button>
                    <button onclick="pressKey(5)">5</button>
                    <button onclick="pressKey(6)">6</button>
                    <button onclick="pressKey(7)">7</button>
                    <button onclick="pressKey(8)">8</button>
                    <button onclick="pressKey(9)">9</button>
                    <button class="btn-cancel" onclick="actionCancel()">XXX</button>
                    <button onclick="pressKey(0)">0</button>
                    <button class="btn-valid" onclick="actionValider()">OK</button>
                </div>

                <div class="bottom-slot-zone">
                    <div class="card-mask"></div>
                    <div class="physical-slot"></div>
                    <div id="fake-card" class="vertical-card">
                        <div class="chip"></div>
                        <div class="wifi-icon">)))</div>
                        <div class="visa-text">VISA</div>
                    </div>
                </div>
            </div>

            <button id="btn-insert-remove" class="btn-action" onclick="gererCarte()">
                👆 INSÉRER CB
            </button>
        </div>

        <div class="scanner-section">
            <h3>💳 CCE</h3>
            <p style="font-size:0.85em; color:#666; text-align:center; margin-top:0;">Scan Infrarouge</p>
            
            <div class="scanner-device">
                <div class="scanner-window">
                    <div id="laser" class="laser-beam"></div>
                </div>
            </div>

            <div id="carte-cce" class="cce-card">
                <div class="cce-logo-container">4E</div>
                <div class="barcode"></div>
                <div class="cce-text">CARTE CCE</div>
            </div>

            <button id="btn-scan" class="btn-action btn-scan-action" onclick="scannerCarteCCE()">
                <i class="fas fa-barcode"></i> SCANNER CCE
            </button>
        </div>

    </div>

    <script src="<?= racine() ?>js/commun.js"></script>
    <script src="tpe_logic.js"></script>
</body>
</html>
