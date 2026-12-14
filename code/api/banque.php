<?php
// api/banque.php
header('Content-Type: application/json');
header("Access-Control-Allow-Origin: *");

$codeSaisi = $_POST['code'] ?? '';
$montant = floatval($_POST['montant'] ?? 0);
$typeAction = $_POST['action'] ?? 'paiement'; // 'paiement' ou 'pre_auth'

// --- CONFIG TEST ---
$bonCode = "1234";
$soldeCompte = 100.00;     // Le client a 100€
$cautionPlein = 120.00;    // La station demande 120€ de garantie pour le 24/24
// -------------------

$response = [];

// 1. Vérification du Code (Toujours la même)
if ($codeSaisi !== $bonCode) {
    $response['status'] = 'bad_code';
    $response['message'] = 'Code incorrect';
    echo json_encode($response);
    exit;
}

// 2. Logique selon le type d'action
if ($typeAction === 'pre_auth') {
    // Mode 24/24 : On vérifie si le client a la caution (ex: 120€)
    // OU, pour être gentil, on accepte s'il a au moins 10€ pour commencer
    if ($soldeCompte >= 10) { 
        $response['status'] = 'success';
        $response['message'] = 'Autorisation accordée';
        $response['max_autorise'] = $soldeCompte; // On renvoie combien il peut mettre max
    } else {
        $response['status'] = 'no_funds';
        $response['message'] = 'Solde insuffisant pour caution';
    }
} else {
    // Mode Caisse Classique : On vérifie le montant exact
    if ($soldeCompte >= $montant) {
        $response['status'] = 'success';
        $response['message'] = 'Paiement accepté';
    } else {
        $response['status'] = 'no_funds';
        $response['message'] = 'Fonds insuffisants';
    }
}

echo json_encode($response);
?>