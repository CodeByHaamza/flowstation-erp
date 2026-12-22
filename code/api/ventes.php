<?php
declare(strict_types=1);

require __DIR__ . '/../../src/bootstrap.php';
require __DIR__ . '/../../src/ventes.php';

servir([
    'GET jour' => ['employe', fn (Saisie $s) => ['ventes' => ventes_du_jour($s)]],
    'POST encaisser' => ['employe', encaisser(...)],

    /* Les pompes 3 et 4 servent d'abord et encaissent ensuite : le carburant sort de la cuve tout de suite. */
    'POST tirer' => ['employe', fn (Saisie $s) => tirer_carburant($s->entier('id'), $s->nombre('quantite', 0.01, 1000))],

    /* Le client simulé d'une borne en libre-service, depuis le module des pompes. */
    'POST borne' => ['employe', function (Saisie $s) {
        $ligne = ligne_verifiee($s);
        $pompe = $s->entier('borne', 1, 14);
        return ['vente' => en_transaction(fn () => ecrire_vente([$ligne], ['cb' => $ligne['montant']], pompe: $pompe))];
    }],

    'GET releves' => ['gerant', fn () => ['releves' => releves()]],
    'POST valider' => ['gerant', function (Saisie $s) {
        $date = $s->date('date');
        $validees = requete("UPDATE TransactionsJours SET statut = 'validee' WHERE statut = 'attente' AND date = ?", [$date])->rowCount();
        return $validees > 0 ? ['validees' => $validees] : throw new Refus('Aucune vente à valider ce jour-là.', 404);
    }],
]);
