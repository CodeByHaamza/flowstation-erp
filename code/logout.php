<?php
// code/logout.php
session_start();
session_destroy(); // On détruit la session

// Redirection vers l'index racine (Accueil général) au lieu du login
header("Location: index.php");
exit();
?>