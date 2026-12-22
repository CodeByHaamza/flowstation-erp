<?php
declare(strict_types=1);

require __DIR__ . '/../../src/bootstrap.php';
require __DIR__ . '/../../src/livraisons.php';

function livraison(int $id): array
{
    return ligne('SELECT * FROM Reapprovisionnement WHERE rea_id = ?', [$id]) ?? throw new Refus('Commande introuvable.', 404);
}

/** La date et l'intervalle demandés, tous deux facultatifs. */
function programme(Saisie $s): array
{
    $date = $s->fourni('date') ? $s->date('date') : null;
    if ($date !== null && $date < jour('today')) {
        throw new Refus('La date est déjà passée.');
    }
    return [$date, $date !== null && $s->fourni('intervalle') ? $s->entier('intervalle', 1, 365) : null];
}

servir([
    /* Appelée à l'ouverture du tableau de bord. */
    'POST avancer' => ['employe', function () {
        avancer_livraisons();
        return ['alertes' => commander_si_besoin()];
    }],

    'GET liste' => ['gerant', function () {
        avancer_livraisons();
        return ['livraisons' => lignes(
            "SELECT r.*, (SELECT GROUP_CONCAT(nom SEPARATOR ', ') FROM (
                SELECT c.rea_id, p.libelle AS nom FROM ContenuReappro c JOIN Produit p USING (pro_id)
                UNION ALL SELECT c.rea_id, k.nom FROM ContenuReapproCarbu c JOIN Carburant k USING (car_id)
             ) x WHERE x.rea_id = r.rea_id) AS contenu
             FROM Reapprovisionnement r ORDER BY r.rea_id DESC"
        )];
    }],
    'GET detail' => ['gerant', function (Saisie $s) {
        $id = $s->entier('id');
        return ['livraison' => livraison($id), 'articles' => lignes(
            "SELECT 'produit' AS type, c.pro_id AS id, p.libelle AS nom, c.qte AS quantite FROM ContenuReappro c JOIN Produit p USING (pro_id) WHERE c.rea_id = ?
             UNION ALL SELECT 'carburant', c.car_id, k.nom, c.ltr FROM ContenuReapproCarbu c JOIN Carburant k USING (car_id) WHERE c.rea_id = ?",
            [$id, $id]
        )];
    }],

    'POST creer' => ['gerant', function (Saisie $s) {
        [$date, $intervalle] = programme($s);
        $articles = $s->liste('articles');
        if ($articles === []) {
            throw new Refus('Choisissez au moins un article.');
        }
        en_transaction(fn () => remplir_livraison(creer_livraison($date, $intervalle), $articles));
    }],
    'POST modifier' => ['gerant', function (Saisie $s) {
        $id = $s->entier('id');
        [$date, $intervalle] = programme($s);
        en_transaction(function () use ($s, $id, $date, $intervalle) {
            $etat = ligne('SELECT etat FROM Reapprovisionnement WHERE rea_id = ? FOR UPDATE', [$id])['etat'] ?? throw new Refus('Commande introuvable.', 404);
            if ($etat === 'termine') {
                throw new Refus('Cette commande est déjà livrée.', 409);
            }
            requete('UPDATE Reapprovisionnement SET date = ?, etat = ?, intervalle_jours = ? WHERE rea_id = ?', [$date, etat_pour($date), $intervalle, $id]);
            remplir_livraison($id, $s->liste('articles'));
        });
    }],
    'POST annuler' => ['gerant', function (Saisie $s) {
        $id = $s->entier('id');
        livraison($id);
        if (requete("UPDATE Reapprovisionnement SET etat = 'inactif', date = NULL, intervalle_jours = NULL WHERE rea_id = ? AND etat <> 'termine'", [$id])->rowCount() === 0) {
            throw new Refus('Cette commande ne peut plus être annulée.', 409);
        }
    }],
]);
