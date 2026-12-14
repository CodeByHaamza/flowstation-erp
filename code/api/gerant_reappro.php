<?php
// code/api/gerant_reappro.php
header('Content-Type: application/json');
require_once '../db.php';
require_once '_auth_guard.php';
require_gerant();

$action = $_POST['action'] ?? ($_GET['action'] ?? '');

try {
    $today = date('Y-m-d');
    $hour  = (int)date('H');
    $dateJPlus2 = date('Y-m-d', strtotime('+2 days'));

    // 1. Passage automatique de 'a_venir' (ou 'inactif' avec date) à 'actif' à J-2
    $stmtActivate = $pdo->prepare("UPDATE Reapprovisionnement SET etat = 'actif' WHERE (etat = 'a_venir' OR etat = 'inactif') AND date IS NOT NULL AND date <= ?");
    $stmtActivate->execute([$dateJPlus2]);

    // 2. Traitement des 'actif' au jour J après 6h00 (ou jours passés)
    $op = ($hour >= 6) ? '<=' : '<';
    $stmtExpired = $pdo->prepare("SELECT rea_id, date, intervalle_jours FROM Reapprovisionnement WHERE etat = 'actif' AND date $op ? AND date IS NOT NULL");
    $stmtExpired->execute([$today]);
    $expiredReappros = $stmtExpired->fetchAll(PDO::FETCH_ASSOC);

    foreach ($expiredReappros as $reappro) {
        $expired_id = $reappro['rea_id'];
        
        // Sécurité pour ne pas traiter deux fois le même
        $stmtCheck = $pdo->prepare("SELECT etat FROM Reapprovisionnement WHERE rea_id = ?");
        $stmtCheck->execute([$expired_id]);
        if ($stmtCheck->fetchColumn() === 'termine') continue;

        // On marque le réapprovisionnement comme terminé
        $pdo->prepare("UPDATE Reapprovisionnement SET etat = 'termine' WHERE rea_id = ?")->execute([$expired_id]);

        // Mise à jour des stocks carburant
        $stmtCarbu = $pdo->prepare("SELECT car_id, ltr FROM ContenuReapproCarbu WHERE rea_id = ?");
        $stmtCarbu->execute([$expired_id]);
        foreach ($stmtCarbu->fetchAll(PDO::FETCH_ASSOC) as $row) {
            $pdo->prepare("UPDATE StockCarburant SET stock = LEAST(stock + ?, stock_max) WHERE car_id = ?")
                ->execute([$row['ltr'], $row['car_id']]);
        }

        // Mise à jour des stocks produits
        $stmtProd = $pdo->prepare("SELECT pro_id, qte FROM ContenuReappro WHERE rea_id = ?");
        $stmtProd->execute([$expired_id]);
        foreach ($stmtProd->fetchAll(PDO::FETCH_ASSOC) as $row) {
            $pdo->prepare("UPDATE Produit SET stock = stock + ? WHERE pro_id = ?")
                ->execute([$row['qte'], $row['pro_id']]);
        }

        // GESTION DE LA RÉCURRENCE
        if (!empty($reappro['intervalle_jours']) && $reappro['intervalle_jours'] > 0) {
            $interval = (int)$reappro['intervalle_jours'];
            $next_date = date('Y-m-d', strtotime($reappro['date'] . " + $interval days"));
            
            // Si la date suivante est dans le passé, on l'avance jusqu'à être dans le futur
            while ($next_date < $today) {
                $next_date = date('Y-m-d', strtotime($next_date . " + $interval days"));
            }

            // Déterminer l'état du prochain réappro (Actif si <= J+2, sinon A venir)
            $next_etat = ($next_date <= $dateJPlus2) ? 'actif' : 'a_venir';

            $stmtMax = $pdo->query("SELECT MAX(rea_id) FROM Reapprovisionnement");
            $new_rea_id = ($stmtMax->fetchColumn() ?: 0) + 1;

            $pdo->prepare("INSERT INTO Reapprovisionnement (rea_id, date, etat, intervalle_jours) VALUES (?, ?, ?, ?)")
                ->execute([$new_rea_id, $next_date, $next_etat, $interval]);

            // Copie des articles
            $pdo->prepare("INSERT INTO ContenuReappro (rea_id, pro_id, qte) SELECT ?, pro_id, qte FROM ContenuReappro WHERE rea_id = ?")
                ->execute([$new_rea_id, $expired_id]);

            $pdo->prepare("INSERT INTO ContenuReapproCarbu (rea_id, car_id, ltr) SELECT ?, car_id, ltr FROM ContenuReapproCarbu WHERE rea_id = ?")
                ->execute([$new_rea_id, $expired_id]);
        }
    }


    if ($action === 'get_all_reappros') {
        $stmt = $pdo->query("SELECT rea_id, date, etat, intervalle_jours FROM Reapprovisionnement ORDER BY rea_id DESC");
        $reappros = $stmt->fetchAll(PDO::FETCH_ASSOC);

        foreach ($reappros as &$r) {
            $stmtContent = $pdo->prepare("
                SELECT p.libelle FROM ContenuReappro cr JOIN Produit p ON cr.pro_id = p.pro_id WHERE cr.rea_id = ?
                UNION
                SELECT c.nom FROM ContenuReapproCarbu crc JOIN Carburant c ON crc.car_id = c.car_id WHERE crc.rea_id = ?
            ");
            $stmtContent->execute([$r['rea_id'], $r['rea_id']]);
            $r['contenu_resume'] = implode(', ', $stmtContent->fetchAll(PDO::FETCH_COLUMN));
        }
        unset($r);

        echo json_encode(['status' => 'success', 'data' => $reappros]);
        exit;
    }

    if ($action === 'get_reappro_details') {
        $rea_id = intval($_POST['rea_id'] ?? 0);
        
        $stmt = $pdo->prepare("SELECT rea_id, date, etat, intervalle_jours FROM Reapprovisionnement WHERE rea_id = ?");
        $stmt->execute([$rea_id]);
        $reappro = $stmt->fetch(PDO::FETCH_ASSOC);

        if (!$reappro) {
            echo json_encode(['status' => 'error', 'message' => 'Réapprovisionnement introuvable']);
            exit;
        }

        $stmtProd = $pdo->prepare("
            SELECT cr.pro_id, cr.qte, p.libelle, 'Produit' as type_article
            FROM ContenuReappro cr
            JOIN Produit p ON cr.pro_id = p.pro_id
            WHERE cr.rea_id = ?
        ");
        $stmtProd->execute([$rea_id]);
        $prods = $stmtProd->fetchAll(PDO::FETCH_ASSOC);

        $stmtCarbu = $pdo->prepare("
            SELECT cc.car_id as pro_id, cc.ltr as qte, c.nom as libelle, 'Energie' as type_article
            FROM ContenuReapproCarbu cc
            JOIN Carburant c ON cc.car_id = c.car_id
            WHERE cc.rea_id = ?
        ");
        $stmtCarbu->execute([$rea_id]);
        $carbus = $stmtCarbu->fetchAll(PDO::FETCH_ASSOC);

        $contenu = array_merge($prods, $carbus);

        echo json_encode(['status' => 'success', 'reappro' => $reappro, 'contenu' => $contenu]);
        exit;
    }

    if ($action === 'get_all_products') {
        $stmt_prod = $pdo->query("SELECT pro_id as id, libelle, emoji, 'Produit' as type_article FROM Produit ORDER BY libelle");
        $produits = $stmt_prod->fetchAll(PDO::FETCH_ASSOC);

        $stmt_ene = $pdo->query("SELECT car_id as id, nom as libelle, '⛽' as emoji, 'Energie' as type_article FROM Carburant ORDER BY nom");
        $energies = $stmt_ene->fetchAll(PDO::FETCH_ASSOC);

        $tous_articles = array_merge($produits, $energies);
        
        echo json_encode(['status' => 'success', 'data' => $tous_articles]);
        exit;
    }

    if ($action === 'change_state') {
        $rea_id = intval($_POST['rea_id'] ?? 0);
        $etat = $_POST['etat'] ?? '';

        if ($etat === 'inactif') {
            $pdo->prepare("UPDATE Reapprovisionnement SET etat = 'inactif', date = NULL, intervalle_jours = NULL WHERE rea_id = ?")->execute([$rea_id]);
        }
        echo json_encode(['status' => 'success']);
        exit;
    }

    if ($action === 'update_reappro') {
        $rea_id = intval($_POST['rea_id'] ?? 0);
        $items = isset($_POST['items']) ? json_decode($_POST['items'], true) : [];
        $new_date = !empty($_POST['date']) ? $_POST['date'] : null;
        $intervalle = !empty($_POST['intervalle_jours']) ? intval($_POST['intervalle_jours']) : null;

        if ($new_date && $new_date < $today) { echo json_encode(['status' => 'error', 'message' => 'Date dans le passé.']); exit; }

        $stmtCheck = $pdo->prepare("SELECT etat FROM Reapprovisionnement WHERE rea_id = ?");
        $stmtCheck->execute([$rea_id]);
        $etatActuel = $stmtCheck->fetchColumn();
        
        if ($etatActuel === 'termine') { echo json_encode(['status' => 'error', 'message' => 'Impossible de modifier un réappro terminé.']); exit; }

        $pdo->beginTransaction();
        
        // Détermination du nouvel état selon la date
        if ($new_date) {
            $new_etat = ($new_date <= $dateJPlus2) ? 'actif' : 'a_venir';
        } else {
            $new_etat = 'inactif';
        }

        $pdo->prepare("UPDATE Reapprovisionnement SET date = ?, intervalle_jours = ?, etat = ? WHERE rea_id = ?")->execute([$new_date, $intervalle, $new_etat, $rea_id]);

        $pdo->prepare("DELETE FROM ContenuReappro WHERE rea_id = ?")->execute([$rea_id]);
        $pdo->prepare("DELETE FROM ContenuReapproCarbu WHERE rea_id = ?")->execute([$rea_id]);

        $stmtInsProd = $pdo->prepare("INSERT INTO ContenuReappro (rea_id, pro_id, qte) VALUES (?, ?, ?)");
        $stmtInsCarbu = $pdo->prepare("INSERT INTO ContenuReapproCarbu (rea_id, car_id, ltr) VALUES (?, ?, ?)");

        foreach ($items as $item) {
            if (floatval($item['qte']) > 0) {
                if ($item['type'] === 'Produit') {
                    $stmtInsProd->execute([$rea_id, $item['pro_id'], intval($item['qte'])]);
                } else {
                    $stmtInsCarbu->execute([$rea_id, $item['pro_id'], floatval($item['qte'])]);
                }
            }
        }
        
        $pdo->commit();
        echo json_encode(['status' => 'success']);
        exit;
    }

    if ($action === 'create_reappro') {
        $date = !empty($_POST['date']) ? $_POST['date'] : null;
        $intervalle = !empty($_POST['intervalle_jours']) ? intval($_POST['intervalle_jours']) : null;
        $items = isset($_POST['items']) ? json_decode($_POST['items'], true) : [];

        if ($date && $date < $today) { echo json_encode(['status' => 'error', 'message' => 'Date passée.']); exit; }
        if (empty($items)) { echo json_encode(['status' => 'error', 'message' => 'Sélectionnez au moins un article.']); exit; }

        $pdo->beginTransaction();

        // Détermination de l'état
        if ($date) {
            $etat = ($date <= $dateJPlus2) ? 'actif' : 'a_venir';
        } else {
            $etat = 'inactif';
        }

        $stmtMax = $pdo->query("SELECT MAX(rea_id) FROM Reapprovisionnement");
        $max = $stmtMax->fetchColumn();
        $new_rea_id = $max ? $max + 1 : 1;

        $pdo->prepare("INSERT INTO Reapprovisionnement (rea_id, date, etat, intervalle_jours) VALUES (?, ?, ?, ?)")->execute([$new_rea_id, $date, $etat, $intervalle]);

        $stmtInsProd = $pdo->prepare("INSERT INTO ContenuReappro (rea_id, pro_id, qte) VALUES (?, ?, ?)");
        $stmtInsCarbu = $pdo->prepare("INSERT INTO ContenuReapproCarbu (rea_id, car_id, ltr) VALUES (?, ?, ?)");

        foreach ($items as $item) {
            if (floatval($item['qte']) > 0) {
                if ($item['type'] === 'Produit') {
                    $stmtInsProd->execute([$new_rea_id, $item['pro_id'], intval($item['qte'])]);
                } else {
                    $stmtInsCarbu->execute([$new_rea_id, $item['pro_id'], floatval($item['qte'])]);
                }
            }
        }

        $pdo->commit();
        echo json_encode(['status' => 'success']);
        exit;
    }

    echo json_encode(['status' => 'error', 'message' => 'Action inconnue']);
} catch (PDOException $e) {
    if ($pdo->inTransaction()) { $pdo->rollBack(); }
    echo json_encode(['status' => 'error', 'message' => 'Erreur SQL : ' . $e->getMessage()]);
}
?>