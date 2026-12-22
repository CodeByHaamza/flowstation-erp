<?php
declare(strict_types=1);

require __DIR__ . '/../src/bootstrap.php';

servir(['GET ' => ['public', fn () => ['base' => ligne('SELECT COUNT(*) AS produits FROM Produit')['produits'] > 0 ? 'prête' : 'vide']]]);
