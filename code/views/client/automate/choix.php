<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <title>Automate - Choix Énergie</title>
    <link rel="stylesheet" href="automate_style.css">
</head>
<body class="borne-bg">
    <div class="screen kiosk-bezel">
        <div class="content">
            
            <div id="step-choice" style="width: 100%; display: flex; flex-direction: column; align-items: center;">
                <h1 class="titre-service">Quelle énergie souhaitez-vous ?</h1>
                
                <div class="energie-container">
                    <div class="card-energie carburant" onclick="choisirTypeEnergie('fuel')">
                        <div class="emoji-big">⛽</div>
                        <h2>Carburant</h2>
                        <p>Essence, Diesel, E85</p>
                    </div>

                    <div class="card-energie electrique" onclick="choisirTypeEnergie('electric')">
                        <div class="emoji-big">⚡</div>
                        <h2>Électricité</h2>
                        <p>Recharge Rapide / Lente</p>
                    </div>
                </div>

                <a href="index.php" class="btn-retour-subtle" style="margin-top: 40px;">← Retour Accueil</a>
            </div>

            <div id="step-fuel-list" style="display: none; width: 100%; text-align: center;">
                <h2 style="color:#1a365d; margin-bottom:30px;">Choisissez votre carburant</h2>
                
                <div id="carburants-list" class="carburants-container">
                    </div>

                <button onclick="retourChoixEnergie()" class="btn-retour-subtle" style="margin-top: 50px; background:white; border:none; cursor:pointer;">
                    ← Retour Choix Énergie
                </button>
            </div>
            
        </div>
        
        <div class="footer footer-borne">
            © Projet 4E 2025/2026 Terminal Automate
        </div>
    </div>

    <script src="automate_logic.js"></script>
</body>
</html>