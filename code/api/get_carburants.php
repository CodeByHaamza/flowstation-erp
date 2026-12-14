<?php
// code/api/get_carburants.php
header('Content-Type: application/json');

// Inclusion de la connexion
require_once '../db.php'; 

try {
    $listeFinale = [];

    // 1. Récupération des Carburants (Essence/Diesel)
    // On garde la logique de stock pour eux
    $queryFuel = "SELECT c.car_id as id, c.nom, c.prix, c.min_livrable, s.stock, s.stock_max
                  FROM Carburant c
                  JOIN StockCarburant s ON c.car_id = s.car_id";
    $stmt = $pdo->query($queryFuel);
    $carburants = $stmt->fetchAll(PDO::FETCH_ASSOC);

    foreach($carburants as $carb) {
        $seuil = $carb['stock_max'] * 0.10;
        $dispo = ($carb['stock'] > $seuil);
        
        $listeFinale[] = [
            'id' => $carb['id'],
            'nom' => $carb['nom'],
            'prix' => $carb['prix'],
            'min_livrable' => floatval($carb['min_livrable']),
            'type' => 'fuel',
            'unit' => 'L',
            'disponible' => $dispo
        ];
    }

    // 2. Récupération de l'Électricité (Ta nouvelle table)
    // Pas de gestion de stock pour l'élec, c'est toujours dispo.
    $queryElec = "SELECT elec_id, Type, prix FROM ElectriciteTarif";
    $stmtElec = $pdo->query($queryElec);
    $electrics = $stmtElec->fetchAll(PDO::FETCH_ASSOC);

    foreach($electrics as $elec) {
        // On formate pour que ça ressemble à un carburant
        $listeFinale[] = [
            'id' => $elec['elec_id'],
            'nom' => "Charge " . $elec['Type'], // Ex: "Charge Rapide"
            'prix' => $elec['prix'],
            'type' => 'electric',  // Marqueur pour le JS
            'unit' => 'kWh',
            'disponible' => true
        ];
    }
    
    // On renvoie la liste fusionnée
    echo json_encode(['status' => 'success', 'data' => $listeFinale]);

} catch (Exception $e) {
    echo json_encode(['status' => 'error', 'message' => "Erreur BDD : " . $e->getMessage()]);
}
?>