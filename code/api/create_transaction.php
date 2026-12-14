<?php
/**
 * code/api/create_transaction.php — Enregistrement d'une transaction en attente
 *
 * Reçoit les données d'une vente (panier, montant, mode de paiement) en JSON
 * via le corps de la requête POST, et les sauvegarde dans le fichier tampon
 * data/transactions_attente.json (buffer local).
 *
 * Les transactions restent dans ce buffer jusqu'à ce que le gérant les valide
 * en fin de journée via valider_donnees.php, qui les transfère dans la base de
 * données (table TransactionsJours + tables de contenu).
 *
 * Format JSON attendu en entrée :
 * {
 *   "num_caisse"      : int|null,        // Numéro de caisse (optionnel)
 *   "num_pompe"       : int|null,        // Numéro de pompe (optionnel)
 *   "mode"            : string,          // Mode de paiement brut (ex: "CB", "CCE", "ESPECE", "MIXTE")
 *   "total"           : float,           // Montant total
 *   "panier"          : array,           // Liste des articles vendus
 *   "cce_id"          : string|null,     // ID carte CCE (si paiement CCE)
 *   "detail_paiement" : string|null      // Détail répartition paiement mixte (ex: "CCE 60% + CB 40%")
 * }
 *
 * Réponse JSON :
 *   Succès → { "status": "success", "tran_id": "tx_abc123", "message": "..." }
 *   Erreur → { "status": "error", "message": "..." }
 */

header('Content-Type: application/json');
date_default_timezone_set('Europe/Paris'); // Timestamps en heure française

// Lecture du corps de la requête (JSON brut)
$data = json_decode(file_get_contents('php://input'), true);

if (!$data) {
    echo json_encode(['status' => 'error', 'message' => 'Aucune donnée JSON reçue.']);
    exit;
}

try {
    // --- Extraction et normalisation des champs ---

    $num_caisse = $data['num_caisse'] ?? null;
    $num_pompe  = $data['num_pompe']  ?? null;

    // Normalisation du mode de paiement (insensible à la casse)
    $raw_mode      = strtoupper(trim($data['mode'] ?? 'CB'));
    $type_paiement = 'CB'; // Valeur par défaut

    if (strpos($raw_mode, 'CCE') !== false) {
        $type_paiement = 'CCE';
    } elseif (strpos($raw_mode, 'ESPEC') !== false || strpos($raw_mode, 'CASH') !== false) {
        $type_paiement = 'ESPECE';
    }

    // Le paiement mixte est détecté après les autres modes (priorité maximale)
    if (strpos(strtoupper($data['mode'] ?? ''), 'MIXTE') !== false) {
        $type_paiement = 'MIXTE';
    }

    // Montant total (accepte "total" ou "prix" selon l'émetteur)
    $prix   = $data['total'] ?? $data['prix'] ?? 0;
    $panier = $data['panier'] ?? [];

    // Si le num_pompe n'est pas fourni directement, on le cherche dans les articles du panier
    // (cas où le carburant est ajouté au panier avec un champ pump_id)
    if (!$num_pompe) {
        foreach ($panier as $item) {
            if (isset($item['pump_id'])) {
                $num_pompe = $item['pump_id'];
                break;
            }
        }
    }

    $cce_id          = $data['cce_id']          ?? null;
    $detail_paiement = $data['detail_paiement'] ?? null; // Ex: "CCE 60% (36€) + CB 40% (24€)"

    // --- Construction de l'objet transaction ---
    $transaction = [
        'temp_id'         => uniqid('tx_'),      // Identifiant temporaire unique (ex: tx_66f1a2b3c4d)
        'date'            => date('Y-m-d'),        // Date du jour (Europe/Paris)
        'heure'           => date('H:i:s'),        // Heure courante
        'num_caisse'      => $num_caisse,
        'num_pompe'       => $num_pompe,
        'type_paiement'   => $type_paiement,
        'prix'            => $prix,
        'panier'          => $panier,
        'cce_id'          => $cce_id,
        'detail_paiement' => $detail_paiement
    ];

    // --- Écriture dans le buffer JSON ---

    // Crée le répertoire data/ si nécessaire (première utilisation)
    if (!is_dir('../data')) {
        mkdir('../data', 0777, true);
    }

    $jsonFile = '../data/transactions_attente.json';

    // Lecture sécurisée : vérifie l'existence ET le format valide du fichier
    $currentData = [];
    if (file_exists($jsonFile)) {
        $content = file_get_contents($jsonFile);
        $decoded = json_decode($content, true);
        if (is_array($decoded)) {
            $currentData = $decoded;
        }
        // Si le JSON est corrompu, on repart d'un tableau vide (évite un crash)
    }

    // Ajout de la nouvelle transaction au tableau existant
    $currentData[] = $transaction;

    // Sauvegarde avec JSON_PRETTY_PRINT pour lisibilité en mode debug
    file_put_contents($jsonFile, json_encode($currentData, JSON_PRETTY_PRINT));

    echo json_encode([
        'status'  => 'success',
        'tran_id' => $transaction['temp_id'],
        'message' => 'Transaction sauvegardée.'
    ]);

} catch (Exception $e) {
    echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
}
?>
