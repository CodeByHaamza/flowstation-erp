<?php
declare(strict_types=1);

require __DIR__ . '/../../src/bootstrap.php';
require __DIR__ . '/../../src/ventes.php';
require __DIR__ . '/../../src/banque.php';

servir([
    'POST payer' => ['employe', function (Saisie $s) {
        $montant = $s->nombre('montant');
        autorisation_bancaire($s->texte('code', 4), $montant);
        retenir_paiement('cb', $montant);
    }],
]);
