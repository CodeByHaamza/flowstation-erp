<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Connexion - Station 4E</title>
    <link rel="stylesheet" href="login_style.css">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css">
</head>
<body>

   
    <div class="nav-bar-global">
        <a href="index.php" class="nav-btn-global">
            <i class="fas fa-home"></i> Accueil
        </a>
    </div>

   

    <div class="terminal-wrapper">
        
        <div class="terminal-header">
            <span class="brand"><i class="fas fa-gas-pump"></i> STATION 4E - ACCÈS SÉCURISÉ</span>
            <span class="clock"><?= date('H:i') ?></span>
        </div>

     

        <div class="terminal-body">
            
            <div class="login-card">
                
                <div class="card-header">
                    <h2>Identification</h2>
                    <p>Veuillez entrer vos accès employé</p>
                </div>

                <div class="card-body">
                    <form id="connexion" style="display:flex; flex-direction:column; gap:15px;">
                        <div class="input-group">
                            <i class="fas fa-user"></i>
                            <input type="text" name="identifiant" placeholder="Identifiant" required autocomplete="username" inputmode="numeric">
                        </div>

                        <div class="input-group">
                            <i class="fas fa-key"></i>
                            <input type="password" name="mot_de_passe" placeholder="Mot de passe" required autocomplete="current-password">
                        </div>

                        <div id="erreur" class="error-box hidden" role="alert"></div>

                        <button type="submit" class="btn-maquette green">
                            Se Connecter <i class="fas fa-check"></i>
                        </button>
                    </form>
                </div>

                <div class="card-footer">
                    Accès réservé au personnel
                </div>
            </div>

        </div>
    </div>

    <script src="js/commun.js"></script>
    <script src="js/connexion.js"></script>
</body>
</html>
