<?php
declare(strict_types=1);

require __DIR__ . '/../../src/bootstrap.php';

const TYPES = ['CLIENT', 'AUTRE', 'EQUIPEMENT', 'STOCK', 'INFRASTRUCTURE', 'INFORMATIQUE', 'SECURITE'];

function fiche(Saisie $s): array
{
    $heure = $s->obligatoire('heure', 8);
    if (!preg_match('/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/', $heure)) {
        throw new Refus('L\'heure est invalide.');
    }
    return [$s->date('date'), $heure, $s->choix('type', TYPES), $s->obligatoire('detail', 5000), $s->obligatoire('solution', 5000)];
}

/** Une fiche archivée ne bouge plus. */
function changer_fiche(int $id, string $champs, array $valeurs): void
{
    $statut = ligne('SELECT statut FROM FicheIncident WHERE fich_id = ?', [$id])['statut'] ?? throw new Refus('Fiche introuvable.', 404);
    if ($statut === 'archivee') {
        throw new Refus('Cette fiche est archivée.', 409);
    }
    requete("UPDATE FicheIncident SET $champs WHERE fich_id = ? AND statut = 'attente'", [...$valeurs, $id]);
}

servir([
    'GET liste' => ['gerant', fn () => ['incidents' => lignes('SELECT * FROM FicheIncident ORDER BY date DESC, heure DESC')]],
    'POST creer' => ['gerant', fn (Saisie $s) => requete('INSERT INTO FicheIncident (date, heure, type, detail, solution) VALUES (?, ?, ?, ?, ?)', fiche($s))],
    'POST modifier' => ['gerant', fn (Saisie $s) => changer_fiche($s->entier('id'), 'date = ?, heure = ?, type = ?, detail = ?, solution = ?', fiche($s))],
    'POST archiver' => ['gerant', fn (Saisie $s) => changer_fiche($s->entier('id'), "statut = 'archivee'", [])],
]);
