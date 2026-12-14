<?php
// code/api/gerant_incidents.php
header('Content-Type: application/json');

require_once '../db.php';
require_once '_auth_guard.php';
require_gerant();

$csvFile = '../data/incidents_attente.csv';

if (!is_dir('../data')) {
    mkdir('../data', 0777, true);
}
if (!file_exists($csvFile)) {
    $file = fopen($csvFile, 'w');
    fputcsv($file, ['ID', 'Date', 'Heure', 'Type', 'Detail', 'Solution'], ';');
    fclose($file);
}

$action = $_POST['action'] ?? $_GET['action'] ?? '';

// LISTER LES INCIDENTS (Fusion BDD + CSV)
if ($action === 'list') {
    $all_incidents = [];

    // 1. Récupérer les incidents déjà validés (BDD)
    try {
        $stmt = $pdo->query("SELECT * FROM FicheIncident ORDER BY date DESC, heure DESC");
        while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
            $all_incidents[] = [
                'id' => 'db_' . $row['fich_id'],
                'date' => $row['date'],
                'heure' => $row['heure'],
                'type' => $row['type'],
                'detail' => $row['detail'],
                'solution' => $row['solution'],
                'status' => 'validated'
            ];
        }
    } catch (Exception $e) {
        // Si la table est vide ou erreur, on ignore pour le moment
    }

    // 2. Récupérer les incidents en attente (CSV local)
    if (($handle = fopen($csvFile, "r")) !== FALSE) {
        $header = fgetcsv($handle, 1000, ";");
        while (($data = fgetcsv($handle, 1000, ";")) !== FALSE) {
            $all_incidents[] = [
                'id' => $data[0],
                'date' => $data[1],
                'heure' => $data[2],
                'type' => $data[3],
                'detail' => $data[4],
                'solution' => $data[5],
                'status' => 'pending'
            ];
        }
        fclose($handle);
    }

    // 3. Trier tout par Date et Heure (du plus récent au plus ancien)
    usort($all_incidents, function($a, $b) {
        $timeA = strtotime($a['date'] . ' ' . $a['heure']);
        $timeB = strtotime($b['date'] . ' ' . $b['heure']);
        return $timeB - $timeA;
    });

    echo json_encode(['success' => true, 'incidents' => $all_incidents]);
    exit;
}

if ($action === 'create') {
    $id = uniqid(); 
    $date = $_POST['date'] ?? '';
    $heure = $_POST['heure'] ?? '';
    $type = $_POST['type'] ?? '';
    $detail = $_POST['detail'] ?? '';
    $solution = $_POST['solution'] ?? '';

    if (empty($date) || empty($heure) || empty($type) || empty($detail) || empty($solution)) {
        echo json_encode(['success' => false, 'message' => 'Tous les champs sont obligatoires.']);
        exit;
    }

    $file = fopen($csvFile, 'a');
    fputcsv($file, [$id, $date, $heure, $type, $detail, $solution], ';');
    fclose($file);

    echo json_encode(['success' => true, 'message' => 'Incident créé avec succès.']);
    exit;
}

if ($action === 'update') {
    $id = $_POST['id'] ?? '';
    $date = $_POST['date'] ?? '';
    $heure = $_POST['heure'] ?? '';
    $type = $_POST['type'] ?? '';
    $detail = $_POST['detail'] ?? '';
    $solution = $_POST['solution'] ?? '';

    if (empty($id) || empty($date) || empty($heure) || empty($type) || empty($detail) || empty($solution)) {
        echo json_encode(['success' => false, 'message' => 'Tous les champs sont obligatoires.']);
        exit;
    }

    $rows = [];
    if (($handle = fopen($csvFile, "r")) !== FALSE) {
        while (($data = fgetcsv($handle, 1000, ";")) !== FALSE) {
            if ($data[0] === $id) {
                $rows[] = [$id, $date, $heure, $type, $detail, $solution];
            } else {
                $rows[] = $data;
            }
        }
        fclose($handle);
    }

    $file = fopen($csvFile, 'w');
    foreach ($rows as $row) {
        fputcsv($file, $row, ';');
    }
    fclose($file);

    echo json_encode(['success' => true, 'message' => 'Incident modifié avec succès.']);
    exit;
}

echo json_encode(['success' => false, 'message' => 'Action inconnue.']);
?>