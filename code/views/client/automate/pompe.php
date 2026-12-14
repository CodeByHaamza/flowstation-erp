<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <title>Automate - Pompe</title>
    <link rel="stylesheet" href="automate_style.css">
</head>
<body class="borne-bg">
    <div class="screen kiosk-bezel">
        <div class="content" style="background-color: #ffffff; width: 100%; height: 100%; display: flex; flex-direction: column; padding: 20px; box-sizing: border-box;">
            
            <div id="etape-paiement" style="text-align: center; margin-top: auto; margin-bottom: auto;">
                <h2 class="titre-service" style="color: #1a365d;">Veuillez payer pour débloquer la pompe</h2>
                <button id="btn-simuler-paiement" class="btn-servir" style="padding: 15px 30px; border-radius: 10px; border:none; color:white; font-weight:bold; cursor:pointer;">Aller au Paiement</button>
            </div>

            <div id="etape-pompe" style="display: none; width: 100%; height: 100%; flex-direction: column;">
                <div style="width: 100%; margin-bottom: 10px; text-align: left;">
                    <h3 style="color: #1a365d; font-size: 1.4em; border-bottom: 2px solid #eee; padding-bottom: 5px; margin: 0;">Distribution en cours...</h3>
                </div>

                <div class="pump-grid">
                    <div class="pump-stats">
                        <div class="stat-row">
                            <div class="label-box">Prix au litre :</div>
                            <div class="value-oval"><span id="display-prix-litre">--,--</span> €</div>
                        </div>
                        <div class="stat-row">
                            <div class="label-box">Quantité délivrée :</div>
                            <div class="value-oval"><span id="display-volume">0.00</span> L</div>
                        </div>
                        <div class="stat-row">
                            <div class="label-box">Total à payer :</div>
                            <div class="value-oval" style="color: #27ae60;"><span id="display-total">0.00</span> €</div>
                        </div>
                    </div>
                    <div class="pump-type">
                        <div class="fuel-type-box">
                            <span style="font-size: 1.2em; color: #1a365d; font-weight: bold;">Carburant<br>sélectionné</span>
                            <span id="display-nom-carburant" class="big-fuel-name">---</span>
                        </div>
                    </div>
                </div>
                
                <div class="message-zone">
                    <div id="msg-reservoir" class="text-reservoir" style="display: none;">⚠️ RÉSERVOIR PLEIN !</div>
                </div>

                <div class="actions-container">
                    <button id="btn-servir" class="btn-action-pump btn-servir">MAINTENIR ⛽</button>
                    <button id="btn-ranger" class="btn-action-pump btn-ranger" disabled>RANGER (FIN)</button>
                    <button id="btn-test-plein" class="btn-action-pump btn-test">TEST (40L)</button>
                </div>
            </div>

            <div id="modal-fin" class="modal-overlay" style="display: none;">
                <div class="modal-box">
                    <div style="background: #e6f3ff; color: #1a365d; padding: 15px; border-radius: 8px; margin-bottom: 20px; font-weight: bold;">✅ Transaction Terminée</div>
                    <p style="font-size: 1.2em; color: #1a365d;">Vous avez servi :<br><strong><span id="fin-litres">0</span> L</strong> pour <strong><span id="fin-total">0</span> €</strong></p>
                    <button id="btn-ok" class="btn-servir" style="width:100%; margin-top:20px; border:none; padding:10px; border-radius:5px; color:white; font-weight:bold; cursor:pointer;">OK</button>
                </div>
            </div>

            <div id="view-m5-automate" class="modal-overlay" style="display: none; z-index: 1500;">
                <div class="modal-box">
                    <h2 class="titre-service" style="margin-bottom:20px;">Souhaitez-vous un reçu ?</h2>
                    <div style="display:flex; gap:20px; justify-content:center;">
                        <button class="btn-servir" style="padding:15px 30px; border:none; border-radius:8px; color:white; font-weight:bold; cursor:pointer;" onclick="lancerSequenceImpressionAutomate()">OUI !</button>
                        <button class="btn-ranger" style="padding:15px 30px; border:none; border-radius:8px; color:white; font-weight:bold; cursor:pointer;" onclick="quitterAutomate()">NON</button>
                    </div>
                    <p style="font-size:0.8em; color:#7f8c8d; margin-top:15px;">Sans réponse, retour accueil dans 1 min.</p>
                </div>
            </div>

            <div id="view-m6-automate" class="modal-overlay" style="display: none; z-index: 1600;">
                <div class="modal-box" style="border-top-color: #e74c3c;">
                    <div style="background: #ff3b30; color: white; padding: 10px; border-radius: 5px; font-weight: bold; margin-bottom: 15px;">⚠️ Erreur impression</div>
                    <p>L'imprimante ne répond pas.</p>
                    <button class="btn-servir" style="margin-top:15px; border:none; padding:10px 20px; border-radius:5px; color:white; font-weight:bold; cursor:pointer;" onclick="quitterAutomate()">Fermer</button>
                </div>
            </div>

            <div id="receipt-anim-container" class="receipt-container hidden">
                <div class="receipt-paper-anim" id="printable-area">
                    <div class="r-logo">STATION 4E</div>
                    <div class="r-header">Reçu Automate<br><span id="r-date"></span></div>
                    <div class="r-dashed"></div>
                    <div id="r-items-automate"></div>
                    <div class="r-dashed"></div>
                    <div class="r-total">TOTAL: <span id="r-total-automate"></span></div>
                    <div class="r-mode">Mode: Automate 24/7</div>
                    <div class="r-footer">Merci et à bientôt !</div>
                    <div class="r-barcode">|||| |||| || ||||</div>
                </div>
            </div>
        </div>
        <div class="footer">© Projet 4E 2025/2026 Terminal Distributeur Energie</div>
    </div>
    <script src="automate_logic.js"></script>
</body>
</html>