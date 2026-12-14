<?php
// code/api/api_bilan_qualite.php
session_start();
require_once '../db.php';

header('Content-Type: application/json');

if (!isset($_SESSION['user_id']) || $_SESSION['is_gerant'] != 1) {
    echo json_encode(['success' => false, 'message' => 'Non autorisé.']);
    exit;
}

// Le fichier texte qui stockera les brouillons
$draft_file = 'brouillons_bilans.txt';
$action = $_REQUEST['action'] ?? '';

// =========================================================
// GET LIST : On récupère la BDD et le .txt pour les fusionner
// =========================================================
if ($_SERVER['REQUEST_METHOD'] === 'GET' && $action === 'list') {
    $all_bilans = [];

    // 1. Lire les brouillons depuis le fichier .txt
    if (file_exists($draft_file)) {
        $content = file_get_contents($draft_file);
        $drafts = json_decode($content, true);
        if ($drafts) {
            foreach ($drafts as $draft) {
                // On rajoute virtuellement "Brouillon" pour que le JS le reconnaisse
                $draft['statut'] = 'Brouillon';
                $all_bilans[] = $draft;
            }
        }
    }

    // 2. Lire les bilans validés depuis la BDD (La BDD ne contient QUE des validés)
    try {
        $stmt = $pdo->query("SELECT bil_id, date, contenu, nom_g, nom_dr FROM Bilan");
        $bdd_bilans = $stmt->fetchAll(PDO::FETCH_ASSOC);
        foreach ($bdd_bilans as $b) {
            // On rajoute virtuellement "Envoyé"
            $b['statut'] = 'Envoyé';
            $all_bilans[] = $b;
        }
    } catch (PDOException $e) {
        // En cas d'erreur BDD, on continue avec seulement les brouillons
    }

    echo json_encode($all_bilans);
    exit;
}

// =========================================================
// POST ACTIONS : Brouillon ou Pousser en BDD
// =========================================================
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $id = $_POST['bil_id'] ?? '';
    $date = trim($_POST['date'] ?? '');
    $nom_g = trim($_POST['nom_g'] ?? '');
    $nom_dr = trim($_POST['nom_dr'] ?? '');
    $contenu = trim($_POST['contenu'] ?? '');

    // --- ACTION : ENREGISTRER BROUILLON DANS LE .TXT ---
    if ($action === 'draft') {
        $drafts = [];
        if (file_exists($draft_file)) {
            $drafts = json_decode(file_get_contents($draft_file), true) ?: [];
        }

        // Si c'est un nouveau, on lui invente un ID local
        if (empty($id) || !str_starts_with($id, 'local_')) {
            $id = 'local_' . uniqid();
        }

        $new_draft = [
            'bil_id' => $id,
            'date' => $date,
            'nom_g' => $nom_g,
            'nom_dr' => $nom_dr,
            'contenu' => $contenu
        ];

        // On remplace si l'ID existe, sinon on l'ajoute
        $found = false;
        foreach ($drafts as $key => $val) {
            if ($val['bil_id'] === $id) {
                $drafts[$key] = $new_draft;
                $found = true;
                break;
            }
        }
        if (!$found) {
            $drafts[] = $new_draft;
        }

        // On sauvegarde dans le fichier texte
        file_put_contents($draft_file, json_encode($drafts));
        
        echo json_encode(['success' => true, 'bil_id' => $id]);
        exit;
    }

    // --- ACTION : POUSSER EN BDD ET SUPPRIMER DU .TXT ---
    if ($action === 'push') {
        if (empty($date) || empty($nom_g) || empty($nom_dr) || empty($contenu)) {
            echo json_encode(['success' => false, 'message' => 'Veuillez remplir tous les champs.']);
            exit;
        }

        try {
            // L'insertion ne nécessite plus de statut
            $stmt = $pdo->prepare("INSERT INTO Bilan (date, nom_g, nom_dr, contenu) VALUES (?, ?, ?, ?)");
            $stmt->execute([$date, $nom_g, $nom_dr, $contenu]);

            // Si le bilan poussé était un brouillon, on le supprime du fichier .txt !
            if (!empty($id) && str_starts_with($id, 'local_')) {
                if (file_exists($draft_file)) {
                    $drafts = json_decode(file_get_contents($draft_file), true) ?: [];
                    $drafts = array_filter($drafts, function($val) use ($id) {
                        return $val['bil_id'] !== $id;
                    });
                    file_put_contents($draft_file, json_encode(array_values($drafts))); // Réindexe et sauvegarde
                }
            }

            echo json_encode(['success' => true]);
        } catch (PDOException $e) {
            echo json_encode(['success' => false, 'message' => 'Erreur BDD : ' . $e->getMessage()]);
        }
        exit;
    }
}
?>