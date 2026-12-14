<?php
/**
 * code/api/check_alertes_stock.php — Vérification des stocks et réapprovisionnement automatique
 *
 * Cet endpoint est appelé automatiquement à chaque chargement du dashboard
 * (via fetch dans dashboard_logic.js). Il effectue deux tâches principales :
 *
 * ── TÂCHE 1 : Traitement des réappros arrivés à échéance ─────────────────────
 *   Pour chaque commande de réapprovisionnement en état 'actif' dont la date
 *   est passée (à partir de 6h du matin) :
 *     - Les carburants commandés sont ajoutés au stock (plafonné à stock_max)
 *     - Les produits commandés sont ajoutés au stock Produit
 *     - L'état passe à 'termine'
 *   Les commandes 'a_venir' expirées passent à 'inactif' sans appliquer le stock.
 *
 * ── TÂCHE 2 : Détection des stocks critiques et création de réappros auto ────
 *   Pour chaque carburant avec un stock ≤ 20% de sa capacité maximale :
 *     - Si aucun réappro 'a_venir' ou 'actif' n'est déjà en cours pour ce carburant
 *     → Création automatique d'une commande de réapprovisionnement :
 *         * Date prévue : J+7
 *         * Quantité : stock_max - stock_actuel (pour revenir à 100%)
 *         * État : 'actif' (appliqué dès J+7 à 6h)
 *     - Un message d'alerte est préparé pour l'affichage dans le dashboard
 *
 * Réponse JSON :
 *   Succès → { "success": true, "alertes": ["⚠️ message1", ...] }
 *   Erreur → { "success": false, "error": "message d'erreur" }
 *
 * Note : Les alertes sont des chaînes formatées pour l'affichage direct dans l'interface.
 *        Si alertes = [], aucune notification n'est affichée.
 */

require_once '../db.php';
header('Content-Type: application/json');

try {
    // ─── TÂCHE 1 : Application des réappros arrivés à échéance ──────────────

    $today = date('Y-m-d');
    $hour  = (int)date('H');

    // La livraison est considérée effective à partir de 6h du matin
    // Avant 6h : on ne traite que les commandes antérieures au jour J
    // À partir de 6h : on traite aussi celles du jour J
    $dateCondition = ($hour >= 6) ? "date <= '$today'" : "date < '$today'";

    // Récupération de tous les réappros actifs arrivés à échéance
    $stmtExpired = $pdo->query("
        SELECT rea_id FROM Reapprovisionnement
        WHERE etat = 'actif' AND $dateCondition AND date IS NOT NULL
    ");
    $expiredIds = $stmtExpired->fetchAll(PDO::FETCH_COLUMN);

    foreach ($expiredIds as $expired_id) {
        // Application des carburants commandés au stock (sans dépasser stock_max)
        $stmtCarbu = $pdo->prepare("SELECT car_id, ltr FROM ContenuReapproCarbu WHERE rea_id = ?");
        $stmtCarbu->execute([$expired_id]);
        foreach ($stmtCarbu->fetchAll(PDO::FETCH_ASSOC) as $row) {
            $pdo->prepare("UPDATE StockCarburant SET stock = LEAST(stock + ?, stock_max) WHERE car_id = ?")
                ->execute([$row['ltr'], $row['car_id']]);
        }

        // Application des produits commandés au stock Produit
        $stmtProd = $pdo->prepare("SELECT pro_id, qte FROM ContenuReappro WHERE rea_id = ?");
        $stmtProd->execute([$expired_id]);
        foreach ($stmtProd->fetchAll(PDO::FETCH_ASSOC) as $row) {
            $pdo->prepare("UPDATE Produit SET stock = stock + ? WHERE pro_id = ?")
                ->execute([$row['qte'], $row['pro_id']]);
        }
    }

    // Passage des réappros actifs livrés → 'termine' (date conservée pour l'historique)
    if (!empty($expiredIds)) {
        $pdo->query("
            UPDATE Reapprovisionnement
            SET etat = 'termine'
            WHERE etat = 'actif' AND $dateCondition AND date IS NOT NULL
        ");
    }

    // Les réappros 'a_venir' non lancés et expirés → 'inactif' (date effacée)
    // Ces commandes n'ont jamais été activées, elles sont simplement annulées
    $pdo->query("
        UPDATE Reapprovisionnement
        SET etat = 'inactif', date = NULL
        WHERE etat = 'a_venir' AND $dateCondition AND date IS NOT NULL
    ");

    // ─── TÂCHE 2 : Détection des stocks critiques ────────────────────────────

    // Récupération de tous les carburants avec leur niveau de stock et capacité maximale
    $stmt = $pdo->query("
        SELECT c.car_id, c.nom, s.stock, s.stock_max AS capacite_max
        FROM Carburant c
        JOIN StockCarburant s ON c.car_id = s.car_id
    ");
    $carburants = $stmt->fetchAll(PDO::FETCH_ASSOC);

    $alertes = []; // Messages à retourner pour affichage dans le dashboard

    foreach ($carburants as $carb) {
        $id          = $carb['car_id'];
        $nom         = $carb['nom'];
        $stock       = floatval($carb['stock']);
        $capaciteMax = floatval($carb['capacite_max']);

        // Seuil critique : stock ≤ 20% de la capacité maximale
        if ($capaciteMax > 0 && $stock <= ($capaciteMax * 0.20)) {

            // Vérification qu'aucun réappro n'est déjà en cours pour ce carburant
            // (évite de créer des doublons si le stock reste critique plusieurs jours)
            $checkReappro = $pdo->prepare("
                SELECT r.rea_id, r.date, crc.ltr
                FROM Reapprovisionnement r
                JOIN ContenuReapproCarbu crc ON r.rea_id = crc.rea_id
                WHERE crc.car_id = ? AND r.etat IN ('a_venir', 'actif')
            ");
            $checkReappro->execute([$id]);

            if ($checkReappro->rowCount() == 0) {
                // Aucun réappro en cours → création automatique

                $quantiteACommander = $capaciteMax - $stock;          // Quantité pour revenir à 100%
                $datePrevue         = date('Y-m-d', strtotime('+1 week')); // Livraison prévue J+7

                $pdo->beginTransaction();

                // Génération du prochain rea_id (auto-incrémenté manuellement)
                $stmtMax    = $pdo->query("SELECT MAX(rea_id) FROM Reapprovisionnement");
                $max        = $stmtMax->fetchColumn();
                $new_rea_id = $max ? $max + 1 : 1;

                // Création de la commande de réapprovisionnement
                $insertReappro = $pdo->prepare("INSERT INTO Reapprovisionnement (rea_id, date, etat) VALUES (?, ?, 'actif')");
                $insertReappro->execute([$new_rea_id, $datePrevue]);

                // Ajout du carburant concerné à la commande
                $insertCarbu = $pdo->prepare("INSERT INTO ContenuReapproCarbu (rea_id, car_id, ltr) VALUES (?, ?, ?)");
                $insertCarbu->execute([$new_rea_id, $id, $quantiteACommander]);

                $pdo->commit();

                // Préparation du message d'alerte pour l'interface
                $alertes[] = "⚠️ ALERTE : Stock critique pour le $nom ($stock L). Un réappro automatique de $quantiteACommander L a été lancé pour le $datePrevue.";
            }
            // Si un réappro est déjà actif ou à venir → pas d'alerte, pas de doublon
        }
    }

    echo json_encode(['success' => true, 'alertes' => $alertes]);

} catch (Exception $e) {
    // Annulation en cas d'erreur pendant la création d'un réappro automatique
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    echo json_encode(['success' => false, 'error' => $e->getMessage()]);
}
?>
