<?php
declare(strict_types=1);

require __DIR__ . '/../../src/bootstrap.php';

/* La messagerie avec la direction est simulée : les courriels restent dans la base, rien ne part sur Internet. */

const DESTINATAIRES = ['direction.regionale@station4e.fr', 'assistant.direction@station4e.fr'];
const PIECE_MAX = 5 * 1024 * 1024;
const TYPES_DE_PIECE = [
    'pdf' => ['application/pdf'], 'png' => ['image/png'], 'jpg' => ['image/jpeg'], 'jpeg' => ['image/jpeg'],
    'txt' => ['text/plain'], 'csv' => ['text/csv', 'text/plain'],
    'docx' => ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/zip'],
    'xlsx' => ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/zip'],
];

/** Hors de la racine du site : une pièce ne se lit que par cette page, une fois connecté. */
function dossier_des_pieces(): string
{
    return getenv('DATA_DIR') ?: sys_get_temp_dir() . '/flowstation';
}

/** Les pièces envoyées, vérifiées d'après leur contenu et pas seulement leur nom. @return list<array{nom: string, source: string}> */
function pieces_recues(): array
{
    $pieces = [];
    $envoi = $_FILES['pieces'] ?? ['name' => []];
    foreach ($envoi['name'] as $i => $nom) {
        $nom = mb_substr(basename((string) $nom), -120);
        $types = TYPES_DE_PIECE[strtolower(pathinfo($nom, PATHINFO_EXTENSION))] ?? null;
        if ($envoi['error'][$i] !== UPLOAD_ERR_OK || $envoi['size'][$i] > PIECE_MAX) {
            throw new Refus("« $nom » est trop lourd (5 Mo au plus) ou n'est pas arrivé entier.");
        }
        if ($types === null || !in_array((new finfo(FILEINFO_MIME_TYPE))->file($envoi['tmp_name'][$i]), $types, true)) {
            throw new Refus("« $nom » n'est pas d'un type accepté.");
        }
        $pieces[] = ['nom' => $nom, 'source' => $envoi['tmp_name'][$i]];
    }
    return $pieces;
}

servir([
    'GET liste' => ['gerant', function () {
        $courriels = array_column(lignes('SELECT * FROM Courriel ORDER BY date DESC, cou_id DESC'), null, 'cou_id');
        foreach (lignes('SELECT pie_id, cou_id, nom FROM PieceJointe ORDER BY pie_id') as $piece) {
            $courriels[$piece['cou_id']]['pieces'][] = $piece;
        }
        return ['courriels' => array_values($courriels)];
    }],
    'POST envoyer' => ['gerant', function (Saisie $s) {
        $valeurs = [$s->choix('destinataire', DESTINATAIRES), $s->obligatoire('sujet', 200), $s->obligatoire('message', 20_000), maintenant()];
        $pieces = pieces_recues();
        if (!is_dir(dossier_des_pieces()) && !mkdir(dossier_des_pieces(), 0700, true)) {
            throw new RuntimeException('Dossier des pièces jointes impossible à créer.');
        }
        en_transaction(function () use ($valeurs, $pieces) {
            requete("INSERT INTO Courriel (sens, destinataire, sujet, message, date) VALUES ('envoye', ?, ?, ?, ?)", $valeurs);
            $courriel = (int) db()->lastInsertId();
            foreach ($pieces as ['nom' => $nom, 'source' => $source]) {
                $fichier = bin2hex(random_bytes(16));
                if (!move_uploaded_file($source, dossier_des_pieces() . "/$fichier")) {
                    throw new RuntimeException('Pièce jointe impossible à ranger.');
                }
                requete('INSERT INTO PieceJointe (cou_id, nom, fichier) VALUES (?, ?, ?)', [$courriel, $nom, $fichier]);
            }
        });
    }],
    'GET piece' => ['gerant', function (Saisie $s) {
        $piece = ligne('SELECT nom, fichier FROM PieceJointe WHERE pie_id = ?', [$s->entier('id')]);
        $chemin = $piece === null ? '' : dossier_des_pieces() . "/{$piece['fichier']}";
        if (!is_file($chemin)) {
            throw new Refus('Pièce jointe introuvable.', 404);
        }
        header('Content-Type: application/octet-stream');
        header('X-Content-Type-Options: nosniff');
        header("Content-Disposition: attachment; filename*=UTF-8''" . rawurlencode($piece['nom']));
        header('Content-Length: ' . filesize($chemin));
        readfile($chemin);
        exit;
    }],
]);
