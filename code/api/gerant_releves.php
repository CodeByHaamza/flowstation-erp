<?php
// code/api/gerant_releves.php
header('Content-Type: application/json');
date_default_timezone_set('Europe/Paris');

error_reporting(E_ALL);
ini_set('display_errors', 0);

require_once '../db.php';
require_once '_auth_guard.php';
require_gerant();

try {
    $releves = []; 
    
    $jsonFile = '../data/transactions_attente.json';
    if (file_exists($jsonFile)) {
        $content = file_get_contents($jsonFile);
        $txs = json_decode($content, true);
        
        if (is_array($txs)) {
            $carburants = [];
            $stmtC = $pdo->query("SELECT car_id, nom FROM Carburant");
            while($row = $stmtC->fetch()) { $carburants[$row['car_id']] = $row['nom']; }

            $elec = [];
            $stmtE = $pdo->query("SELECT elec_id, Type FROM ElectriciteTarif");
            while($row = $stmtE->fetch()) { $elec[$row['elec_id']] = 'Charge ' . $row['Type']; }
            
            foreach ($txs as $tx) {
                $date = $tx['date'] ?? date('Y-m-d');
                $heure = $tx['heure'] ?? date('H:i:s');
                $prix = floatval($tx['prix'] ?? 0);
                $type_paiement = $tx['type_paiement'] ?? 'Inconnu';
                $panier = $tx['panier'] ?? [];

                $key = $date . '_pending';
                
                if (!isset($releves[$key])) {
                    $releves[$key] = [
                        'date' => $date,
                        'status' => 'pending',
                        'nb_tx' => 0,
                        'total_eur' => 0,
                        'energies' => [],
                        'transactions' => []
                    ];
                }
                
                $releves[$key]['nb_tx']++;
                $releves[$key]['total_eur'] += $prix;
                
                $details_str = [];
                
                foreach ($panier as $item) {
                    if (!empty($item['is_energy'])) {
                        $name = 'Inconnu';
                        if (($item['energy_type'] ?? '') === 'fuel' && isset($item['car_id'])) {
                            $name = $carburants[$item['car_id']] ?? 'Carburant';
                        } elseif (($item['energy_type'] ?? '') === 'electric' && isset($item['elec_id'])) {
                            $name = $elec[$item['elec_id']] ?? 'Électricité';
                        }
                        
                        $vol = floatval($item['volume'] ?? $item['qte'] ?? 0);
                        
                        $prix_ligne = 0;
                        if (isset($item['total'])) $prix_ligne = floatval($item['total']);
                        elseif (isset($item['prix'])) $prix_ligne = floatval($item['prix']);
                        elseif (isset($item['montant'])) $prix_ligne = floatval($item['montant']);
                        elseif (isset($item['prix_unitaire'])) $prix_ligne = floatval($item['prix_unitaire']) * $vol;
                        
                        if ($prix_ligne == 0 && count($panier) == 1) {
                            $prix_ligne = $prix;
                        }

                        if (!isset($releves[$key]['energies'][$name])) {
                            $releves[$key]['energies'][$name] = ['volume' => 0, 'montant' => 0];
                        }
                        $releves[$key]['energies'][$name]['volume'] += $vol;
                        $releves[$key]['energies'][$name]['montant'] += $prix_ligne;
                        
                        $unit = strpos(strtolower($name), 'charge') !== false ? 'kWh' : 'L';
                        $details_str[] = $vol . $unit . " " . $name;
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
                        $details_str[] = $qte . "x " . $proName;
                    }
                }
                
                $releves[$key]['transactions'][] = [
                    'heure' => $heure,
                    'type_paiement' => $type_paiement,
                    'prix' => $prix,
                    'details' => empty($details_str) ? 'Aucun détail' : implode(', ', $details_str)
                ];
            }
        }
    }
    
    $today = date('Y-m-d');
    $stmtToday = $pdo->prepare("SELECT * FROM TransactionsJours WHERE date = ?");
    $stmtToday->execute([$today]);
    $db_txs = $stmtToday->fetchAll(PDO::FETCH_ASSOC);

    if (count($db_txs) > 0) {
        $key = $today . '_validated';
        $releves[$key] = [
            'date' => $today,
            'status' => 'validated',
            'nb_tx' => count($db_txs),
            'total_eur' => 0,
            'energies' => [],
            'transactions' => []
        ];
        
        foreach ($db_txs as $tx) {
            $tx_prix = floatval($tx['prix']);
            $releves[$key]['total_eur'] += $tx_prix;
            $id = $tx['tran_id'];
            $details_str = [];
            
            $stmtC = $pdo->prepare("SELECT c.nom, ct.qte FROM ContenuCarTran ct JOIN Carburant c ON ct.car_id = c.car_id WHERE ct.tran_id = ?");
            $stmtC->execute([$id]);
            $car_rows = $stmtC->fetchAll(PDO::FETCH_ASSOC);

            $stmtE = $pdo->prepare("SELECT e.Type, et.qte FROM ContenuElecTran et JOIN ElectriciteTarif e ON et.elec_id = e.elec_id WHERE et.tran_id = ?");
            $stmtE->execute([$id]);
            $elec_rows = $stmtE->fetchAll(PDO::FETCH_ASSOC);

            $stmtP = $pdo->prepare("SELECT p.libelle, pt.qte FROM ContenuProTran pt JOIN Produit p ON pt.pro_id = p.pro_id WHERE pt.tran_id = ?");
            $stmtP->execute([$id]);
            $pro_rows = $stmtP->fetchAll(PDO::FETCH_ASSOC);

            $prix_attribue = false;

            foreach($car_rows as $row) {
                $name = $row['nom'];
                if(!isset($releves[$key]['energies'][$name])) $releves[$key]['energies'][$name] = ['volume'=>0, 'montant'=>0];
                $releves[$key]['energies'][$name]['volume'] += floatval($row['qte']);
                
                if (!$prix_attribue && count($pro_rows) === 0) {
                    $releves[$key]['energies'][$name]['montant'] += $tx_prix;
                    $prix_attribue = true;
                }
                $details_str[] = $row['qte'] . "L " . $name;
            }
            
            foreach($elec_rows as $row) {
                $name = 'Charge ' . $row['Type'];
                if(!isset($releves[$key]['energies'][$name])) $releves[$key]['energies'][$name] = ['volume'=>0, 'montant'=>0];
                $releves[$key]['energies'][$name]['volume'] += floatval($row['qte']);
                
                if (!$prix_attribue && count($pro_rows) === 0) {
                    $releves[$key]['energies'][$name]['montant'] += $tx_prix;
                    $prix_attribue = true;
                }
                $details_str[] = $row['qte'] . "kWh " . $name;
            }

            foreach($pro_rows as $row) {
                $details_str[] = $row['qte'] . "x " . $row['libelle'];
            }
            
            $releves[$key]['transactions'][] = [
                'heure' => $tx['heure'],
                'type_paiement' => $tx['type_paiement'],
                'prix' => $tx_prix,
                'details' => empty($details_str) ? 'Aucun détail' : implode(', ', $details_str)
            ];
        }
    }
    
    $result = array_values($releves);
    foreach ($result as &$rel) {
        usort($rel['transactions'], function($a, $b) {
            return strcmp($b['heure'], $a['heure']); 
        });
    }
    
    // NOUVEAU TRI : Par date (plus récent en haut), puis les "Non Validés" avant les "Validés"
    usort($result, function($a, $b) {
        $dateCompare = strcmp($b['date'], $a['date']);
        if ($dateCompare !== 0) {
            return $dateCompare;
        }
        if ($a['status'] !== $b['status']) {
            return $a['status'] === 'pending' ? -1 : 1;
        }
        return 0;
    });
    
    echo json_encode(['status' => 'success', 'data' => $result]);
    
} catch (Exception $e) {
    echo json_encode(['status' => 'error', 'message' => "Erreur BDD : " . $e->getMessage()]);
} catch (Error $e) {
    echo json_encode(['status' => 'error', 'message' => "Erreur Système : " . $e->getMessage()]);
}
?>