<?php
/**
 * code/api/cce.php — Gestion des Cartes Client Embarquées (CCE)
 *
 * Endpoint REST multi-action pour la gestion complète du système de fidélité CCE.
 * L'action est sélectionnée via le paramètre GET/POST "action".
 *
 * Paramètre commun : cce_id (GET ou POST) — identifiant de la carte (ex: "CCE-001")
 *
 * ─────────────────────────────────────────────────────────
 * Actions disponibles :
 * ─────────────────────────────────────────────────────────
 *
 * [POST] create_cce        → Crée une nouvelle carte CCE
 *   Params: nom, prenom, email, tel
 *   Retour: { status: "success" }
 *
 * [POST] search_cce        → Cherche une carte par identité exacte
 *   Params: nom, prenom, email, tel
 *   Retour: { status, cce_id } ou { status: "error" }
 *
 * [POST] reissue_cce       → Réémission (transfert crédit vers nouvel ID)
 *   Params: old_id, new_id
 *   Transfère ApportsCredits, copie CCE, supprime l'ancienne
 *
 * [GET]  check             → Vérifie si la carte a un code PIN défini
 *   Retour: { status, needs_code: bool }
 *
 * [POST] set_code          → Définit le code PIN (4 chiffres) en première utilisation
 *   Params: code (4 chiffres)
 *
 * [POST] verify            → Vérifie le code PIN saisi
 *   Params: code
 *   Retour: { status: "success"|"error" }
 *
 * [POST] credit            → Recharge la carte (montant + bonus)
 *   Params: code, montant
 *   - Vérifie montant >= min_cce.txt (défaut 10€)
 *   - Calcule bonus via paliers BonusCCE
 *   - Met à jour CCE.credit, ApportsCredits, HistoriqueApports
 *   Retour: { status, nouveau_solde, bonus }
 *
 * [POST] debit             → Débite la carte lors d'un paiement
 *   Params: code, montant
 *   - Vérifie le solde suffisant
 *   - Soustrait le montant sans bonus
 *   Retour: { status, nouveau_solde } ou { status: "no_funds" }
 *
 * [GET]  get_cce_info      → Informations complètes de la carte
 *   Retour: { status, nom, prenom, solde, dernier_apport, transactions[] }
 *
 * [GET]  get_deleted_bonuses     → Liste des paliers supprimés (corbeille)
 *   Retour: { status, data: [{ tranche, bonus }] }
 *
 * [POST] cleanup_deleted_bonuses → Nettoie la corbeille (après restauration)
 *
 * ─────────────────────────────────────────────────────────
 * Config externe :
 *   api/min_cce.txt — montant minimum de rechargement (défaut: 10€)
 *                      Modifiable par le gérant via cce_parametres
 * ─────────────────────────────────────────────────────────
 */

header('Content-Type: application/json');
require_once '../db.php';

$action   = $_REQUEST['action'] ?? '';
$cce_id   = $_REQUEST['cce_id'] ?? null;
$response = ['status' => 'error', 'message' => 'Action invalide'];

// Chemin vers le fichier de configuration du montant minimum de rechargement CCE
$fichier_min_cce = __DIR__ . '/min_cce.txt';

try {

    // ─── CRÉATION D'UNE NOUVELLE CARTE ───────────────────────────────────────
    if ($action === 'create_cce') {
        $nom    = $_POST['nom']    ?? '';
        $prenom = $_POST['prenom'] ?? '';
        $email  = $_POST['email']  ?? '';
        $tel    = $_POST['tel']    ?? '';

        // La carte est créée sans code PIN (NULL) et avec un crédit initial de 0
        $stmt = $pdo->prepare("INSERT INTO CCE (cce_id, nom, prenom, email, tel, code, credit) VALUES (:id, :nom, :prenom, :email, :tel, NULL, 0)");
        $result = $stmt->execute(['id' => $cce_id, 'nom' => $nom, 'prenom' => $prenom, 'email' => $email, 'tel' => $tel]);
        if ($result) { $response = ['status' => 'success']; }
    }

    // ─── RECHERCHE D'UNE CARTE PAR IDENTITÉ ──────────────────────────────────
    elseif ($action === 'search_cce') {
        $nom    = $_POST['nom']    ?? '';
        $prenom = $_POST['prenom'] ?? '';
        $email  = $_POST['email']  ?? '';
        $tel    = $_POST['tel']    ?? '';

        // Correspondance exacte sur les 4 champs pour éviter les faux positifs
        $stmt = $pdo->prepare("SELECT cce_id FROM CCE WHERE nom = :nom AND prenom = :prenom AND email = :email AND tel = :tel LIMIT 1");
        $stmt->execute(['nom' => $nom, 'prenom' => $prenom, 'email' => $email, 'tel' => $tel]);
        $client = $stmt->fetch();

        if ($client) { $response = ['status' => 'success', 'cce_id' => $client['cce_id']]; }
        else          { $response = ['status' => 'error', 'message' => 'Client non trouvé']; }
    }

    // ─── RÉÉMISSION DE CARTE (transfert de crédit) ────────────────────────────
    elseif ($action === 'reissue_cce') {
        $old_id = $_POST['old_id'] ?? null;
        $new_id = $_POST['new_id'] ?? null;

        if ($old_id && $new_id) {
            // 1. Vérifier que l'ancienne carte existe
            $stmt = $pdo->prepare("SELECT * FROM CCE WHERE cce_id = :old_id");
            $stmt->execute(['old_id' => $old_id]);
            $old_card = $stmt->fetch();

            if ($old_card) {
                // 2. Créer la nouvelle carte avec les mêmes données et le même crédit
                $stmtInsert = $pdo->prepare("INSERT INTO CCE (cce_id, nom, prenom, email, tel, code, credit) VALUES (:new_id, :nom, :prenom, :email, :tel, NULL, :credit)");
                $stmtInsert->execute(['new_id' => $new_id, 'nom' => $old_card['nom'], 'prenom' => $old_card['prenom'], 'email' => $old_card['email'], 'tel' => $old_card['tel'], 'credit' => $old_card['credit']]);

                // 3. Transférer l'historique des rechargements vers le nouvel ID
                $stmtTransfert = $pdo->prepare("UPDATE ApportsCredits SET cce_id = :new_id WHERE cce_id = :old_id");
                $stmtTransfert->execute(['new_id' => $new_id, 'old_id' => $old_id]);

                // 3b. Transférer l'historique détaillé des apports
                $pdo->prepare("UPDATE HistoriqueApports SET cce_id = :new_id WHERE cce_id = :old_id")
                    ->execute(['new_id' => $new_id, 'old_id' => $old_id]);

                // 3c. Transférer les transactions liées à l'ancienne carte
                $pdo->prepare("UPDATE TransactionsJours SET cce_id = :new_id WHERE cce_id = :old_id")
                    ->execute(['new_id' => $new_id, 'old_id' => $old_id]);

                // 4. Supprimer l'ancienne carte (le crédit est préservé sur la nouvelle)
                $stmtDelete = $pdo->prepare("DELETE FROM CCE WHERE cce_id = :old_id");
                $stmtDelete->execute(['old_id' => $old_id]);

                $response = ['status' => 'success'];
            } else { $response = ['status' => 'error', 'message' => 'Ancienne carte introuvable']; }
        }
    }

    // ─── VÉRIFICATION D'EXISTENCE ET DE CODE PIN ─────────────────────────────
    elseif ($action === 'check') {
        if (!$cce_id) exit;
        $stmt = $pdo->prepare("SELECT code FROM CCE WHERE cce_id = :id");
        $stmt->execute(['id' => $cce_id]);
        $carte = $stmt->fetch();

        if ($carte) {
            // needs_code = true si la carte n'a pas encore de code PIN défini
            $response = ['status' => 'success', 'needs_code' => empty($carte['code'])];
        } else {
            $response = ['status' => 'error', 'message' => 'Carte introuvable'];
        }
    }

    // ─── DÉFINITION DU CODE PIN (première utilisation) ───────────────────────
    elseif ($action === 'set_code') {
        if (!$cce_id) exit;
        $code = $_POST['code'] ?? '';
        // Le code doit être exactement 4 caractères (chiffres attendus côté client)
        if (strlen($code) === 4) {
            $stmt = $pdo->prepare("UPDATE CCE SET code = :code WHERE cce_id = :id");
            $stmt->execute(['code' => $code, 'id' => $cce_id]);
            $response = ['status' => 'success', 'message' => 'Code enregistré'];
        }
    }

    // ─── VÉRIFICATION DU CODE PIN ────────────────────────────────────────────
    elseif ($action === 'verify') {
        if (!$cce_id) exit;
        $code = $_POST['code'] ?? '';
        $stmt = $pdo->prepare("SELECT code FROM CCE WHERE cce_id = :id");
        $stmt->execute(['id' => $cce_id]);
        $carte = $stmt->fetch();

        if ($carte && $carte['code'] === $code) {
            $response = ['status' => 'success', 'message' => 'Code valide'];
        } else {
            $response = ['status' => 'error', 'message' => 'Code invalide'];
        }
    }

    // ─── RECHARGEMENT DE LA CARTE (CREDIT) ───────────────────────────────────
    // Le bonus est calculé ici : montant rechargé + points bonus selon paliers BonusCCE
    elseif ($action === 'credit') {
        if (!$cce_id) exit;
        $code    = $_POST['code']    ?? '';
        $montant = floatval($_POST['montant'] ?? 0);

        // Authentification : vérifie la carte ET le code PIN en une seule requête
        $stmt = $pdo->prepare("SELECT credit FROM CCE WHERE cce_id = :id AND code = :code");
        $stmt->execute(['id' => $cce_id, 'code' => $code]);
        $carte = $stmt->fetch();

        if ($carte) {
            // Lecture du montant minimum depuis le fichier de configuration (défaut: 10€)
            $minCce = 10;
            if (file_exists($fichier_min_cce)) {
                $minCce = floatval(file_get_contents($fichier_min_cce));
            }

            if ($montant < $minCce) {
                // Montant insuffisant : retourne le minimum requis pour l'affichage côté client
                $response = ['status' => 'error_min', 'min' => $minCce, 'message' => 'Montant insuffisant'];
            } else {
                // Calcul du bonus : on cherche le palier le plus élevé ≤ montant rechargé
                // Ex: montant=75€ → palier 50€ trouvé → bonus=5pts (si défini ainsi dans BonusCCE)
                $stmtBonus = $pdo->prepare("SELECT bonus FROM BonusCCE WHERE tranche <= :montant ORDER BY tranche DESC LIMIT 1");
                $stmtBonus->execute(['montant' => $montant]);
                $bonusRow    = $stmtBonus->fetch();
                $pointsBonus = $bonusRow ? floatval($bonusRow['bonus']) : 0;

                // Nouveau solde = solde actuel + montant rechargé + bonus
                $creditActuel = floatval($carte['credit']);
                $nouveauSolde = $creditActuel + $montant + $pointsBonus;

                // Mise à jour du solde de la carte
                $pdo->prepare("UPDATE CCE SET credit = :solde WHERE cce_id = :id")
                    ->execute(['solde' => $nouveauSolde, 'id' => $cce_id]);

                // Mise à jour du cumul journalier (ON DUPLICATE KEY = upsert par cce_id + date)
                $pdo->prepare("INSERT INTO ApportsCredits (cce_id, points_ajout, date) VALUES (:id, :ajout, CURDATE()) ON DUPLICATE KEY UPDATE points_ajout = points_ajout + :ajout, date = CURDATE()")
                    ->execute(['id' => $cce_id, 'ajout' => $montant]);

                // Enregistrement dans l'historique (chaque rechargement individuel)
                $pdo->prepare("INSERT INTO HistoriqueApports (cce_id, montant, date) VALUES (?, ?, CURDATE())")
                    ->execute([$cce_id, $montant]);

                $response = ['status' => 'success', 'nouveau_solde' => $nouveauSolde, 'bonus' => $pointsBonus];
            }
        } else {
            $response = ['status' => 'error', 'message' => 'Erreur de code ou carte'];
        }
    }

    // ─── PAIEMENT AVEC LA CARTE (DEBIT) ──────────────────────────────────────
    // Pas de bonus lors d'un paiement : on soustrait simplement le montant
    elseif ($action === 'debit') {
        if (!$cce_id) exit;
        $code    = $_POST['code']    ?? '';
        $montant = floatval($_POST['montant'] ?? 0);

        // Authentification via code PIN + vérification du solde
        $stmt = $pdo->prepare("SELECT credit FROM CCE WHERE cce_id = :id AND code = :code");
        $stmt->execute(['id' => $cce_id, 'code' => $code]);
        $carte = $stmt->fetch();

        if ($carte) {
            $creditActuel = floatval($carte['credit']);
            if ($creditActuel >= $montant) {
                // Solde suffisant : débit simple (sans bonus)
                $nouveauSolde = $creditActuel - $montant;
                $pdo->prepare("UPDATE CCE SET credit = :solde WHERE cce_id = :id")
                    ->execute(['solde' => $nouveauSolde, 'id' => $cce_id]);
                $response = ['status' => 'success', 'nouveau_solde' => $nouveauSolde];
            } else {
                // Solde insuffisant pour couvrir le montant demandé
                $response = ['status' => 'no_funds', 'message' => 'Points insuffisants'];
            }
        } else {
            $response = ['status' => 'error', 'message' => 'Erreur de code ou carte'];
        }
    }

    // ─── INFORMATIONS COMPLÈTES D'UNE CARTE ──────────────────────────────────
    elseif ($action === 'get_cce_info') {
        if (!$cce_id) {
            $response = ['status' => 'error', 'message' => 'ID manquant'];
        } else {
            // Récupération des données de base de la carte
            $stmtCce = $pdo->prepare("SELECT nom, prenom, credit FROM CCE WHERE cce_id = ?");
            $stmtCce->execute([$cce_id]);
            $carte = $stmtCce->fetch(PDO::FETCH_ASSOC);

            if (!$carte) {
                $response = ['status' => 'error', 'message' => 'Carte introuvable'];
            } else {
                // Dernier rechargement enregistré dans l'historique
                $stmtApport = $pdo->prepare("SELECT montant, date FROM HistoriqueApports WHERE cce_id = ? ORDER BY ha_id DESC LIMIT 1");
                $stmtApport->execute([$cce_id]);
                $dernierApport = $stmtApport->fetch(PDO::FETCH_ASSOC);

                // Toutes les transactions liées à cette carte (paiements CCE validés)
                $stmtTx = $pdo->prepare("SELECT tran_id, date, heure, prix, type_paiement FROM TransactionsJours WHERE cce_id = ? ORDER BY tran_id DESC");
                $stmtTx->execute([$cce_id]);
                $transactions = $stmtTx->fetchAll(PDO::FETCH_ASSOC);

                $response = [
                    'status'         => 'success',
                    'nom'            => $carte['nom'],
                    'prenom'         => $carte['prenom'],
                    'solde'          => floatval($carte['credit']),
                    'dernier_apport' => $dernierApport ?: null,
                    'transactions'   => $transactions
                ];
            }
        }
    }

    // ─── CORBEILLE DES PALIERS BONUS SUPPRIMÉS ───────────────────────────────
    // Retourne les paliers de DeleteBonusCCE qui ne sont PAS déjà dans BonusCCE
    // (les paliers restaurés ne doivent pas réapparaître dans la corbeille)
    elseif ($action === 'get_deleted_bonuses') {
        $stmt = $pdo->query("SELECT DISTINCT tranche, bonus FROM DeleteBonusCCE WHERE tranche NOT IN (SELECT tranche FROM BonusCCE) ORDER BY tranche ASC");
        $response = ['status' => 'success', 'data' => $stmt->fetchAll(PDO::FETCH_ASSOC)];
    }

    // ─── NETTOYAGE DE LA CORBEILLE ────────────────────────────────────────────
    // Supprime de DeleteBonusCCE les tranches qui existent déjà dans BonusCCE
    // (appelé après une restauration pour nettoyer la vue corbeille)
    elseif ($action === 'cleanup_deleted_bonuses') {
        $pdo->exec("DELETE FROM DeleteBonusCCE WHERE tranche IN (SELECT tranche FROM BonusCCE)");
        $response = ['status' => 'success'];
    }

} catch (PDOException $e) {
    $response = ['status' => 'error', 'message' => 'Erreur BDD: ' . $e->getMessage()];
}

echo json_encode($response);
?>
