<?php
// code/api/get_produits.php
header('Content-Type: application/json');

// Inclusion de la connexion
require_once '../db.php';

try {
    // On récupère tous les produits
    $stmt = $pdo->query("SELECT * FROM Produit ORDER BY libelle ASC");
    $produits = $stmt->fetchAll();
    
    // On renvoie le tout en JSON
    echo json_encode(['status' => 'success', 'data' => $produits]);
} catch (Exception $e) {
    echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
}
?>