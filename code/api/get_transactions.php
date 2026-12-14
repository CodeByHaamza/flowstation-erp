<?php
// code/api/get_transactions.php
header('Content-Type: application/json');

date_default_timezone_set('Europe/Paris');
require_once '../db.php';

try {
    $heure_min = $_GET['heure_min'] ?? '';
    $heure_max = $_GET['heure_max'] ?? '';
    $montant_min = $_GET['montant_min'] ?? '';
    $montant_max = $_GET['montant_max'] ?? '';
    $type_paiement = $_GET['type_paiement'] ?? '';
    // NOUVEAUX PARAMÈTRES
    $num_caisse = $_GET['num_caisse'] ?? '';
    $num_pompe = $_GET['num_pompe'] ?? '';

    $all_transactions = [];

    // 1. RÉCUPÉRATION DEPUIS LA BDD
    $query = "SELECT tran_id as temp_id, heure, num_caisse, num_pompe, type_paiement, prix 
              FROM TransactionsJours 
              WHERE date = CURDATE()";
    $params = [];

    if (!empty($heure_min)) { $query .= " AND heure >= :h_min"; $params['h_min'] = $heure_min; }
    if (!empty($heure_max)) { $query .= " AND heure <= :h_max"; $params['h_max'] = $heure_max; }
    if (!empty($montant_min)) { $query .= " AND prix >= :m_min"; $params['m_min'] = $montant_min; }
    if (!empty($montant_max)) { $query .= " AND prix <= :m_max"; $params['m_max'] = $montant_max; }
    if (!empty($type_paiement)) { $query .= " AND type_paiement = :type"; $params['type'] = $type_paiement; }
    
    // FILTRES BDD CAISSE/POMPE
    if (!empty($num_caisse)) { $query .= " AND num_caisse = :num_caisse"; $params['num_caisse'] = $num_caisse; }
    if (!empty($num_pompe)) { $query .= " AND num_pompe = :num_pompe"; $params['num_pompe'] = $num_pompe; }

    $stmt = $pdo->prepare($query);
    $stmt->execute($params);
    $db_transactions = $stmt->fetchAll(PDO::FETCH_ASSOC);

    $stmtC = $pdo->prepare("SELECT c.nom, ct.qte FROM ContenuCarTran ct JOIN Carburant c ON ct.car_id = c.car_id WHERE ct.tran_id = ?");
    $stmtE = $pdo->prepare("SELECT e.Type, et.qte FROM ContenuElecTran et JOIN ElectriciteTarif e ON et.elec_id = e.elec_id WHERE et.tran_id = ?");
    $stmtP = $pdo->prepare("SELECT p.libelle, pt.qte FROM ContenuProTran pt JOIN Produit p ON pt.pro_id = p.pro_id WHERE pt.tran_id = ?");

    foreach ($db_transactions as $t) {
        $id = (int)$t['temp_id'];
        $details = [];

        $stmtC->execute([$id]);
        while($row = $stmtC->fetch(PDO::FETCH_ASSOC)) { $details[] = $row['qte']."L ".$row['nom']; }

        $stmtE->execute([$id]);
        while($row = $stmtE->fetch(PDO::FETCH_ASSOC)) { $details[] = $row['qte']."kWh Charge ".$row['Type']; }

        $stmtP->execute([$id]);
        while($row = $stmtP->fetch(PDO::FETCH_ASSOC)) { $details[] = $row['qte']."x ".$row['libelle']; }

        $t['details'] = implode(', ', $details);
        $t['status'] = 'validated'; 
        $all_transactions[] = $t;
    }

    // 2. RÉCUPÉRATION DEPUIS LE LOCAL (Fichier JSON)
    $jsonFile = '../data/transactions_attente.json';
    if (file_exists($jsonFile)) {
        $local_transactions = json_decode(file_get_contents($jsonFile), true) ?: [];
        foreach ($local_transactions as $tx) {
            if (!empty($heure_min) && $tx['heure'] < $heure_min) continue;
            if (!empty($heure_max) && $tx['heure'] > $heure_max) continue;
            if (!empty($montant_min) && $tx['prix'] < $montant_min) continue;
            if (!empty($montant_max) && $tx['prix'] > $montant_max) continue;
            if (!empty($type_paiement) && $tx['type_paiement'] !== $type_paiement) continue;
            
            // FILTRES LOCAL CAISSE/POMPE
            if (!empty($num_caisse) && ($tx['num_caisse'] ?? '') != $num_caisse) continue;
            if (!empty($num_pompe) && ($tx['num_pompe'] ?? '') != $num_pompe) continue;
            
            if ($tx['date'] !== date('Y-m-d')) continue;

            $details = [];
            foreach ($tx['panier'] as $item) {
                if (isset($item['is_energy']) && $item['is_energy']) {
                    $vol = $item['volume'] ?? $item['qte'] ?? 0;
                    
                    if ($item['energy_type'] === 'fuel') {
                        $carName = 'Carburant';
                        if (isset($item['car_id'])) {
                            $stmtC = $pdo->prepare("SELECT nom FROM Carburant WHERE car_id = ? LIMIT 1");
                            $stmtC->execute([$item['car_id']]);
                            $resC = $stmtC->fetch(PDO::FETCH_ASSOC);
                            if ($resC) $carName = $resC['nom'];
                        }
                        $details[] = $vol . "L " . $carName;
                    } else {
                        $details[] = $vol . "kWh Electr.";
                    }
                } else {
                    $qte = $item['qty'] ?? 1;
                    $proCode = $item['code'] ?? '';
                    $proName = $item['name'] ?? $item['libelle'] ?? 'Produit';
                    
                    if ($proName === 'Produit' && $proCode) {
                        $stmtP = $pdo->prepare("SELECT libelle FROM Produit WHERE code = ? LIMIT 1");
                        $stmtP->execute([$proCode]);
                        $res = $stmtP->fetch(PDO::FETCH_ASSOC);
                        if ($res) $proName = $res['libelle'];
                    }
                    $details[] = $qte . "x " . $proName;
                }
            }

            $tx_filtered = [
                'temp_id' => $tx['temp_id'],
                'heure' => $tx['heure'],
                'num_caisse' => $tx['num_caisse'] ?? null,
                'num_pompe' => $tx['num_pompe'] ?? null, 
                'type_paiement' => $tx['type_paiement'],
                'prix' => $tx['prix'],
                'details' => implode(', ', $details),
                'status' => 'pending' 
            ];
            $all_transactions[] = $tx_filtered;
        }
    }

    usort($all_transactions, function($a, $b) {
        return strcmp($b['heure'], $a['heure']);
    });

    echo json_encode(['status' => 'success', 'data' => $all_transactions]);
} catch (PDOException $e) {
    echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
}
?>