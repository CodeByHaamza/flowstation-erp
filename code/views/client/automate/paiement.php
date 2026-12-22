<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <title>Automate - Choix Paiement</title>
    <link rel="stylesheet" href="automate_style.css">
</head>
<body class="borne-bg">
    <div class="screen kiosk-bezel borne-screen" style="position:relative; overflow:hidden;">
        <div class="content" style="padding:0; position:relative; width: 100%; height: 100%;">
            
            <div id="ecran-choix" class="step-screen payment-screen" style="padding-top: 80px;">
                <button class="btn-retour-top" onclick="window.history.back()">← Retour</button>
                
                <h2 style="font-size:36px; margin-bottom: 50px;">Mode de paiement ?</h2>
                <div class="flex-row" style="gap:40px;">
                    <button class="btn-paiement-square" onclick="choisirPaiement('CB')">
                        <span class="big-text">CB</span>
                        <span class="small-text">(Carte Bancaire)</span>
                    </button>
                    <button class="btn-paiement-square" onclick="choisirPaiement('CCE')">
                        <span class="big-text">CCE</span>
                        <span class="small-text">(Carte Pro)</span>
                    </button>
                </div>
            </div>

            <div id="ecran-cb" class="step-screen payment-screen" style="display:none; position:relative; padding: 20px;">
                <button class="btn-retour-top" onclick="retourChoix()">← Retour</button>
                <div style="width: 100%; text-align: left; padding-top: 60px; padding-left: 20px;">
                    <h2 style="font-size:32px; margin-bottom: 30px;">Paiement par CB</h2>
                    <p class="instruction-txt">
                        - Suivez les instructions sur le<br>terminal à votre droite 👉
                    </p>
                </div>
            </div>

            <div id="ecran-cce" class="step-screen payment-screen" style="display:none; position:relative; padding: 20px;">
                <button class="btn-retour-top" onclick="retourChoix()">← Retour</button>
                <div style="width: 100%; text-align: left; padding-top: 40px; padding-left: 20px;">
                    <h2 style="font-size:32px; margin-bottom: 20px;">Carte CCE</h2>
                    <p style="font-size: 1.2em; color: white; margin-bottom: 10px;">1. Saisissez votre N° de carte :</p>
                    <input type="text" id="input-cce-id-borne" placeholder="N° Carte" 
                           style="width: 80%; padding: 15px; font-size: 1.5em; border-radius: 8px; border: none; margin-bottom: 20px; text-align: center;">
                    <p class="instruction-txt">2. Insérez la carte dans le<br>terminal à votre droite 👉</p>
                </div>
            </div>

            <div id="tpe-drawer" class="tpe-drawer">
                <div class="tpe-top-bar">
                    <span>Terminal Paiement</span>
                </div>
                <div class="tpe-machine-area">
                    <div class="tpe-device">
                        <div class="tpe-brand">INGENICO 4E</div>
                        <div class="tpe-screen">
                            <div id="tpe-display">INSÉRER CARTE</div>
                        </div>
                        <div class="tpe-keypad">
                            <button onclick="tpePress(1)">1</button><button onclick="tpePress(2)">2</button><button onclick="tpePress(3)">3</button>
                            <button onclick="tpePress(4)">4</button><button onclick="tpePress(5)">5</button><button onclick="tpePress(6)">6</button>
                            <button onclick="tpePress(7)">7</button><button onclick="tpePress(8)">8</button><button onclick="tpePress(9)">9</button>
                            <button class="k-red" onclick="tpeCancel()">C</button><button onclick="tpePress(0)">0</button><button class="k-grn" onclick="tpeValidate()">O</button>
                        </div>
                        <div class="tpe-slot-wrapper">
                            <div id="tpe-card-obj" class="tpe-card"><div class="tpe-chip"></div><div class="tpe-visa">VISA</div></div>
                        </div>
                    </div>
                    <button id="btn-insert-card" class="btn-insert" onclick="gererCarte()">👆 INSÉRER CARTE</button>
                </div>
            </div>
        </div>
        
        <div class="footer footer-borne">
            © Projet 4E 2025/2026 Terminal Automate
        </div>
    </div>

    <script src="../../../js/commun.js"></script>
    <script src="paiement_logic.js"></script>
</body>
</html>
