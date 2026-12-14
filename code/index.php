<!DOCTYPE html>
<!--
    code/index.php — Portail d'entrée de l'ERP FlowStation

    Cette page est le point d'accès principal de l'application.
    Elle propose trois chemins distincts :

    1. Accès ERP (login.php)
       → Espace sécurisé pour les employés et le gérant.
       → Requiert une authentification (user_id + mot de passe).

    2. Caisse & TPE (views/client/tpe.php)
       → Interface comptoir pour les transactions manuelles.
       → Accessible sans connexion (client au comptoir).

    3. Automate 24/7 (views/client/automate/index.php)
       → Kiosque en libre-service pour carburant et bornes électriques.
       → Accessible sans connexion, disponible en continu.
-->
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>ERP 4E - Accueil</title>
    <link rel="stylesheet" href="style.css">
</head>
<body>
    <!-- Conteneur principal centré -->
    <div class="erp-container">
        <h1>STATION SERVICE - ERP 4E</h1>
        <p class="subtitle">Tableau de bord centralisé</p>

        <!-- Action principale : accès à l'ERP (nécessite une authentification) -->
        <div class="main-action">
            <a href="login.php" class="card card-active card-large" style="border-left-color: #f39c12;">
                <div class="icon">🏪</div>
                <h2>Accès ERP</h2>
                <p>Connexion à l'espace Gérant et Employé</p>
                <span class="status">Espace Sécurisé</span>
            </a>
        </div>

        <!-- Actions secondaires : interfaces publiques (sans connexion requise) -->
        <div class="secondary-actions">
            <!-- TPE Comptoir : pour les paiements manuels face au client -->
            <a href="views/client/tpe.php" class="card card-active card-small">
                <div class="icon">💳</div>
                <h2>Caisse & TPE</h2>
                <p>Paiement comptoir client</p>
            </a>

            <!-- Automate 24/7 : pompes carburant et bornes électriques en libre-service -->
            <a href="views/client/automate/index.php" class="card card-active card-small" style="border-left-color: #3498db;">
                <div class="icon">⛽</div>
                <h2>Automate 24/7</h2>
                <p>Pompe Essence & Borne Électrique</p>
            </a>
        </div>
    </div>
</body>
</html>
