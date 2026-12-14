<?php
// code/api/update_stock.php
header('Content-Type: application/json');

require_once '../db.php';

$data = json_decode(file_get_contents("php://input"));

if(isset($data->car_id) && isset($data->litres)) {
    $car_id = (int) $data->car_id;
    $litres = (float) $data->litres;
    if ($car_id <= 0 || $litres <= 0 || $litres > 1000) {
        http_response_code(400);
        echo json_encode(['status' => 'error', 'message' => 'Paramètres de stock invalides.']);
        exit;
    }

    try {
        $query = "UPDATE StockCarburant SET stock = stock - :litres WHERE car_id = :car_id";
        $stmt = $pdo->prepare($query);
        $stmt->execute([
            ':litres' => $litres,
            ':car_id' => $car_id
        ]);

        echo json_encode(['status' => 'success', 'message' => 'Stock mis à jour avec succès.']);
    } catch (Exception $e) {
        echo json_encode(['status' => 'error', 'message' => "Erreur BDD : " . $e->getMessage()]);
    }
} else {
    echo json_encode(['status' => 'error', 'message' => 'Données manquantes.']);
}
?>