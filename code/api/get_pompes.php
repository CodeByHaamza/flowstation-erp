<?php
// code/api/get_pompes.php
header('Content-Type: application/json');
require_once '../db.php';

try {
    // On récupère le nom du carburant, le stock actuel et le stock max
    $query = "SELECT c.nom, s.stock, s.stock_max 
              FROM Carburant c 
              JOIN StockCarburant s ON c.car_id = s.car_id";
              
    $stmt = $pdo->query($query);
    $stocks = $stmt->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode(['status' => 'success', 'data' => $stocks]);
} catch (PDOException $e) {
    echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
}
?>