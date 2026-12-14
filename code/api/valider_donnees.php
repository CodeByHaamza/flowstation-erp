<?php
/**
 * code/api/valider_donnees.php — Validation du buffer de transactions vers la base de données
 *
 * Endpoint POST appelé par le gérant depuis le module "Relevés" pour valider
 * les transactions d'une journée spécifique stockées dans le buffer JSON local.
 *
 * Processus de validation :
 *   1. Lit data/transactions_attente.json
 *   2. Sépare les transactions de la date demandée des autres
 *   3. Dans une transaction DB atomique :
 *      a. INSERT dans TransactionsJours (une ligne par transaction)
 *      b. INSERT dans ContenuCarTran / ContenuElecTran / ContenuProTran (selon le panier)
 *      c. UPDATE Produit.stock (décrémentation des produits vendus)
 *   4. Commit DB → retire les transactions validées du buffer JSON
 *
 * Format JSON attendu en entrée (corps POST) :
 * {
 *   "type" : "releve_jour",   // Type d'action (seul type supporté)
 *   "date" : "YYYY-MM-DD"    // Date des transactions à valider
 * }
 *
 * Réponse JSON :
 *   Succès → { "status": "success", "message": "Le relevé du YYYY-MM-DD a été validé..." }
 *   Erreur → { "status": "error", "message": "..." }
 *
 * Comportement transactionnel :
 *   - Si une erreur survient pendant l'insertion, un ROLLBACK est effectué.
 *   - Le buffer JSON n'est modifié QU'APRÈS le commit réussi.
 *   - Les transactions des autres jours restent intactes dans le buffer.
 */

header('Content-Type: application/json');
date_default_timezone_set('Europe/Paris');
require_once '../db.php';
require_once '_auth_guard.php';
require_gerant();

$data = json_decode(file_get_contents('php://input'), true);

if (!$data || !isset($data['type'])) {
    echo json_encode(['status' => 'error', 'message' => 'Requête invalide']);
    exit;
}

$type = $data['type'];

if ($type === 'releve_jour') {
    $date = $data['date'] ?? '';
    if (empty($date)) {
        echo json_encode(['status' => 'error', 'message' => 'Date manquante, validation impossible.']);
        exit;
    }

    $jsonFile = '../data/transactions_attente.json';
    if (!file_exists($jsonFile)) {
        echo json_encode(['status' => 'error', 'message' => 'Fichier de transactions introuvable']);
        exit;
    }

    $transactions = json_decode(file_get_contents($jsonFile), true);
    $remaining    = []; // Transactions à conserver dans le buffer (autres dates)
    $to_insert    = []; // Transactions à insérer en base pour la date demandée

    // Tri strict : seules les transactions de la date exacte sont validées
    foreach ($transactions as $tx) {
        if (isset($tx['date']) && $tx['date'] === $date) {
            $to_insert[] = $tx;
        } else {
            $remaining[] = $tx;
        }
    }

    if (count($to_insert) === 0) {
        echo json_encode(['status' => 'error', 'message' => 'Aucune transaction en attente trouvée pour cette date précise.']);
        exit;
    }

    try {
        $pdo->beginTransaction();

        // Génération d'un tran_id auto-incrémenté manuellement (évite les conflits)
        $stmtMax  = $pdo->query("SELECT MAX(tran_id) FROM TransactionsJours");
        $max      = $stmtMax->fetchColumn();
        $newTranId = $max ? $max + 1 : 1;

        foreach ($to_insert as $tx) {
            $num_caisse      = $tx['num_caisse']      ?? null;
            $num_pompe       = $tx['num_pompe']       ?? null;
            $cce_id_tx       = $tx['cce_id']          ?? null;
            $detail_paiement = $tx['detail_paiement'] ?? null; // Détail paiement mixte

            // ── 1. Insertion de la transaction principale ────────────────────
            $stmt = $pdo->prepare("
                INSERT INTO TransactionsJours
                    (tran_id, date, heure, prix, type_paiement, num_caisse, num_pompe, cce_id, detail_paiement)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            ");
            $stmt->execute([
                $newTranId,
                $tx['date'],
                $tx['heure'],
                $tx['prix'],
                $tx['type_paiement'],
                $num_caisse,
                $num_pompe,
                $cce_id_tx,
                $detail_paiement
            ]);

            // ── 2. Insertion des articles du panier selon leur type ──────────
            foreach ($tx['panier'] as $item) {
                if (isset($item['is_energy']) && $item['is_energy']) {
                    // Article énergie (carburant ou électricité)
                    $qte = $item['volume'] ?? $item['qte'] ?? 0;

                    if ($item['energy_type'] === 'fuel' && isset($item['car_id'])) {
                        // Carburant : volume en litres → ContenuCarTran
                        $stmtC = $pdo->prepare("INSERT INTO ContenuCarTran (tran_id, car_id, qte) VALUES (?, ?, ?)");
                        $stmtC->execute([$newTranId, $item['car_id'], $qte]);

                    } elseif ($item['energy_type'] === 'electric' && isset($item['elec_id'])) {
                        // Électricité : volume en kWh → ContenuElecTran
                        $stmtE = $pdo->prepare("INSERT INTO ContenuElecTran (tran_id, elec_id, qte) VALUES (?, ?, ?)");
                        $stmtE->execute([$newTranId, $item['elec_id'], $qte]);
                    }
                } else {
                    // Article produit boutique → ContenuProTran + décrément stock
                    $qte     = $item['qty'] ?? 1;
                    $proCode = $item['code'] ?? null;

                    if ($proCode) {
                        // Résolution du pro_id à partir du code produit (ex: "12345678")
                        $stmtP = $pdo->prepare("SELECT pro_id FROM Produit WHERE code = ?");
                        $stmtP->execute([$proCode]);
                        $pro = $stmtP->fetch(PDO::FETCH_ASSOC);

                        if ($pro) {
                            // Liaison transaction ↔ produit
                            $stmtInsertP = $pdo->prepare("INSERT INTO ContenuProTran (tran_id, pro_id, qte) VALUES (?, ?, ?)");
                            $stmtInsertP->execute([$newTranId, $pro['pro_id'], $qte]);

                            // Décrémentation du stock (GREATEST empêche un stock négatif)
                            $pdo->prepare("UPDATE Produit SET stock = GREATEST(stock - ?, 0) WHERE pro_id = ?")
                                ->execute([$qte, $pro['pro_id']]);
                        }
                        // Si le produit n'existe plus en base, on l'ignore silencieusement
                    }
                }
            }

            $newTranId++; // Prochain tran_id pour la transaction suivante
        }

        // ── 3. Commit : toutes les insertions réussissent ou aucune ──────────
        $pdo->commit();

        // ── 4. Mise à jour du buffer : retire uniquement les transactions validées
        file_put_contents($jsonFile, json_encode($remaining));

        echo json_encode([
            'status'  => 'success',
            'message' => 'Le relevé du ' . $date . ' a été validé et envoyé dans la base de données !'
        ]);

    } catch (Exception $e) {
        // Annulation de toutes les insertions en cas d'erreur
        $pdo->rollBack();
        echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
    }
} else {
    echo json_encode(['status' => 'error', 'message' => 'Type inconnu']);
}
?>
