<?php
// code/api/gerant_tarifs.php
header('Content-Type: application/json');
require_once '../db.php';
require_once '_auth_guard.php';

$action = $_POST['action'] ?? ($_GET['action'] ?? '');
if ($action !== 'get_all') {
    require_gerant();
}

// Chemin absolu pour être SÛR que le fichier se crée dans le dossier "api"
$fichier_min_cce = __DIR__ . '/min_cce.txt';

try {
    if ($action === 'get_all') {
        $stmt = $pdo->query("SELECT car_id as id, nom as libelle, prix, min_livrable, 'fuel' as type FROM Carburant ORDER BY nom");
        $fuels = $stmt->fetchAll(PDO::FETCH_ASSOC);

        $stmt = $pdo->query("SELECT elec_id as id, CONCAT('Recharge ', Type) as libelle, prix, 'electric' as type FROM ElectriciteTarif ORDER BY Type");
        $elecs = $stmt->fetchAll(PDO::FETCH_ASSOC);

        $stmt = $pdo->query("SELECT pro_id as id, libelle, prix, emoji, stock, 'product' as type FROM Produit ORDER BY libelle");
        $prods = $stmt->fetchAll(PDO::FETCH_ASSOC);

        $stmt = $pdo->query("SELECT tranche, bonus FROM BonusCCE ORDER BY tranche ASC");
        $bonus = $stmt->fetchAll(PDO::FETCH_ASSOC);

        // LECTURE DU MINIMUM CCE DEPUIS LE FICHIER SERVEUR
        $min_cce = 10;
        if (file_exists($fichier_min_cce)) {
            $min_cce = floatval(file_get_contents($fichier_min_cce));
        }

        echo json_encode(['status' => 'success', 'data' => [
            'items' => array_merge($fuels, $elecs, $prods),
            'bonus' => $bonus,
            'min_cce' => $min_cce
        ]]);
        exit;
    }

    if ($action === 'update_min_cce') {
        $val = floatval($_POST['val'] ?? 10);
        
        // L'arobase (@) empêche PHP d'afficher des Warnings qui cassent le JSON
        if (@file_put_contents($fichier_min_cce, $val) !== false) {
            echo json_encode(['status' => 'success']);
        } else {
            echo json_encode(['status' => 'error', 'message' => "Le serveur n'a pas les droits pour créer le fichier texte."]);
        }
        exit;
    }

    if ($action === 'update_price') {
        $id = $_POST['id'] ?? '';
        $type = $_POST['type'] ?? '';
        $new_price = floatval($_POST['new_price'] ?? 0);

        if ($new_price <= 0) {
            echo json_encode(['status' => 'error', 'message' => 'Prix invalide']);
            exit;
        }

        if ($type === 'fuel') {
            $min_livrable = isset($_POST['min_livrable']) ? floatval($_POST['min_livrable']) : null;
            if ($min_livrable !== null && $min_livrable >= 0) {
                $stmt = $pdo->prepare("UPDATE Carburant SET prix = :prix, min_livrable = :min WHERE car_id = :id");
                $stmt->execute(['prix' => $new_price, 'min' => $min_livrable, 'id' => $id]);
                echo json_encode(['status' => 'success']);
                exit;
            }
            $stmt = $pdo->prepare("UPDATE Carburant SET prix = :prix WHERE car_id = :id");
        } elseif ($type === 'electric') {
            $stmt = $pdo->prepare("UPDATE ElectriciteTarif SET prix = :prix WHERE elec_id = :id");
        } elseif ($type === 'product') {
            $stmt = $pdo->prepare("UPDATE Produit SET prix = :prix WHERE pro_id = :id");
        } else {
            echo json_encode(['status' => 'error', 'message' => 'Type inconnu']);
            exit;
        }

        $stmt->execute(['prix' => $new_price, 'id' => $id]);
        echo json_encode(['status' => 'success']);
        exit;
    }

    if ($action === 'add_product') {
        $libelle = trim($_POST['libelle'] ?? '');
        $code = trim($_POST['code'] ?? '');
        $prix = floatval($_POST['prix'] ?? 0);
        $emoji = trim($_POST['emoji'] ?? '📦');

        if (empty($libelle) || $prix <= 0) {
            echo json_encode(['status' => 'error', 'message' => 'Nom et prix obligatoires']);
            exit;
        }

        if (empty($code)) {
            $stmtCode = $pdo->query("SELECT code FROM Produit");
            $allCodes = $stmtCode->fetchAll(PDO::FETCH_COLUMN);
            $maxCode = 0;
            foreach ($allCodes as $c) {
                if (is_numeric($c)) {
                    $maxCode = max($maxCode, intval($c));
                }
            }
            $code = str_pad((string)($maxCode + 1), 4, '0', STR_PAD_LEFT);
        }

        $pro_id = strtoupper(substr(uniqid(), -6));
        $stmt = $pdo->prepare("INSERT INTO Produit (pro_id, libelle, code, prix, emoji) VALUES (:id, :libelle, :code, :prix, :emoji)");
        $stmt->execute([
            'id' => $pro_id,
            'libelle' => $libelle,
            'code' => $code,
            'prix' => $prix,
            'emoji' => $emoji
        ]);
        
        echo json_encode(['status' => 'success']);
        exit;
    }

    if ($action === 'update_bonus') {
        $tranches = isset($_POST['tranches']) ? json_decode($_POST['tranches'], true) : [];
        $pdo->query("DELETE FROM BonusCCE");
        if (!empty($tranches)) {
            $stmt = $pdo->prepare("INSERT INTO BonusCCE (tranche, bonus) VALUES (:tranche, :bonus)");
            foreach ($tranches as $t) {
                if (floatval($t['tranche']) > 0) {
                    $stmt->execute([
                        'tranche' => floatval($t['tranche']),
                        'bonus' => intval($t['bonus'])
                    ]);
                }
            }
        }
        echo json_encode(['status' => 'success']);
        exit;
    }

    echo json_encode(['status' => 'error', 'message' => 'Action inconnue']);
} catch (PDOException $e) {
    echo json_encode(['status' => 'error', 'message' => 'Erreur SQL : ' . $e->getMessage()]);
}
?>