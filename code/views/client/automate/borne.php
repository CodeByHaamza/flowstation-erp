<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Borne Électrique</title>
    <link rel="stylesheet" href="automate_style.css">
    <style>
        .btn-retour-top {
            position: absolute; top: 20px; left: 20px;
            background: #8cc6f4; border: 1px solid #5aa7e6;
            font-size: 18px; padding: 8px 20px; border-radius: 20px; cursor: pointer;
            z-index: 50; font-weight: bold; color: #1a365d;
        }
        .btn-retour-top:hover { background: #5aa7e6; color: white; }
    </style>
</head>
<body class="borne-bg">
    <div class="screen kiosk-bezel borne-screen">
        <div class="content" id="borne-content">
            
            <div id="ecran-panne" class="step-screen" style="display: none;">
                <h2>Désolée, le chargeur<br>ne marche pas</h2>
                <p style="margin-top: 40px; font-size: 20px;">Au plaisir de vous<br>revoir</p>
                <button class="btn-retour-subtle" onclick="window.location.href='index.php'" style="margin-top: 30px;">Quitter</button>
            </div>

            <div id="ecran-accueil" class="step-screen">
                <h2>Bienvenue<br>au Distributeur d'énergie<br>électrique</h2>
                <button id="btn-nouvelle-charge" class="btn-borne-blue" style="margin-top: 50px;">Nouvelle Charge</button>
                <button class="btn-retour-subtle" onclick="window.location.href='index.php'" style="margin-top: 30px;">← Retour Menu Principal</button>
            </div>

            <div id="ecran-vitesse" class="step-screen" style="display: none;">
                <button class="btn-retour-top" onclick="showScreen('ecran-accueil')">← Retour</button>
                <h2>Type de charge ?</h2>
                <div class="flex-row" style="margin-top: 30px;">
                    <button id="btn-rapide" class="btn-borne-blue">Rapide ⚡</button>
                    <button id="btn-lente" class="btn-borne-blue">Lente 🔌</button>
                </div>
            </div>

            <div id="ecran-choix" class="step-screen" style="display: none;">
                <button class="btn-retour-top" onclick="showScreen('ecran-vitesse')">← Retour</button>
                <h2>La charge ?</h2>
                <div class="flex-row" style="margin-top: 40px;">
                    <button id="btn-choix-montant" class="btn-borne-blue">Par Montant (€)</button>
                    <button id="btn-choix-charge" class="btn-borne-blue">Par Charge (%)</button>
                </div>
            </div>

            <div id="ecran-montant" class="step-screen" style="display: none;">
                <button class="btn-retour-top" onclick="showScreen('ecran-choix')">← Retour</button>
                <h2>Choisissez un montant</h2>
                <div class="input-group">
                    <span>Charge de </span>
                    <input type="number" id="input-montant" value="10" min="1" step="1">
                    <span> €</span>
                </div>
                <button id="btn-valider-montant" class="btn-valider-vert">Valider</button>
            </div>

            <div id="ecran-pourcentage" class="step-screen" style="display: none;">
                <button class="btn-retour-top" onclick="showScreen('ecran-choix')">← Retour</button>
                <h2>Choisissez un<br>pourcentage de charge</h2>
                <div class="slider-group">
                    <input type="range" id="slider-pourcentage" min="10" max="100" value="10">
                    <input type="text" id="display-pourcentage" value="10" readonly class="input-mini"><span> %</span>
                </div>
                <p class="txt-explicatif">Le pourcentage choisi sera ajouté à votre voiture.</p>
                <button id="btn-valider-pourcentage" class="btn-valider-vert">Valider</button>
            </div>

            <div id="ecran-en-charge" class="step-screen align-left" style="display: none;">
                <div class="info-ligne"><span>Prix :</span> <span class="badge" id="info-prix">0,00 €</span></div>
                <div class="info-ligne"><span>Temps Restant :</span> <span class="badge" id="info-temps">-- min</span></div>
                <div class="info-ligne"><span>Quantité :</span> <span class="badge" id="info-qte-rest">-- kWh</span></div>
                
                <div class="center-btn" style="margin-top: 40px;">
                    <button id="btn-arreter-charge" class="btn-danger-rouge">Arrêter la charge</button>
                </div>
            </div>

            <div id="ecran-fin" class="step-screen align-left" style="display: none;">
                <h2 style="text-align: center;">Charge Terminée</h2>
                <div class="info-ligne"><span>Temps total :</span> <span class="badge" id="fin-temps">0 min</span></div>
                <div class="info-ligne"><span>A payer :</span> <span class="badge" id="fin-prix">0,00 €</span></div>
                
                <div class="center-btn" style="margin-top: 30px;">
                    <button id="btn-payer" class="btn-valider-vert">Payer</button>
                </div>
            </div>

            <div id="view-m5-elec" class="step-screen" style="display: none;">
                <h2 class="titre-service">Souhaitez-vous un reçu ?</h2>
                <div class="flex-row" style="margin-top: 40px;">
                    <button class="btn-valider-vert" onclick="lancerImpressionElec()">OUI !</button>
                    <button class="btn-danger-rouge" onclick="window.location.href='index.php'">NON</button>
                </div>
            </div>

            <div id="modal-erreur-print-elec" class="modal-overlay" style="display: none; z-index: 2000;">
                <div class="modal-box" style="border-top: 10px solid #e74c3c;">
                    <h3 style="color: #e74c3c;">⚠️ Erreur Impression</h3>
                    <p>Imprimante hors ligne.</p>
                    <button class="btn-modal-gray" onclick="window.location.href='index.php'">Ignorer</button>
                </div>
            </div>

        </div>
        
        <div class="footer footer-borne">
            © Projet 4E 2025/2026 Terminal Distributeur Energie
        </div>
    </div>

    <script src="borne_logic.js"></script>
</body>
</html>