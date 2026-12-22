<?php
declare(strict_types=1);

require __DIR__ . '/../../src/bootstrap.php';

/** Crée un bilan, ou remplace un brouillon. Un bilan envoyé ne bouge plus. */
function enregistrer_bilan(Saisie $s, string $statut, bool $complet): array
{
    $lire = fn (string $nom, int $longueur) => $complet ? $s->obligatoire($nom, $longueur) : $s->texte($nom, $longueur);
    $valeurs = [$s->fourni('date') || $complet ? $s->date('date') : date('Y-m-d'), $lire('nom_g', 80), $lire('nom_dr', 80), $lire('contenu', 20_000), $statut];
    if (!$s->fourni('id')) {
        requete('INSERT INTO Bilan (date, nom_g, nom_dr, contenu, statut) VALUES (?, ?, ?, ?, ?)', $valeurs);
        return ['id' => (int) db()->lastInsertId()];
    }
    $id = $s->entier('id');
    if ((ligne('SELECT statut FROM Bilan WHERE bil_id = ?', [$id])['statut'] ?? '') !== 'brouillon') {
        throw new Refus('Ce bilan ne peut plus être modifié.', 409);
    }
    requete("UPDATE Bilan SET date = ?, nom_g = ?, nom_dr = ?, contenu = ?, statut = ? WHERE bil_id = ? AND statut = 'brouillon'", [...$valeurs, $id]);
    return ['id' => $id];
}

servir([
    'GET liste' => ['gerant', fn () => ['bilans' => lignes('SELECT * FROM Bilan ORDER BY date DESC, bil_id DESC')]],
    'POST brouillon' => ['gerant', fn (Saisie $s) => enregistrer_bilan($s, 'brouillon', false)],
    'POST envoyer' => ['gerant', fn (Saisie $s) => enregistrer_bilan($s, 'envoye', true)],
]);
