<?php
declare(strict_types=1);

require __DIR__ . '/../../src/bootstrap.php';
require __DIR__ . '/../../src/ventes.php';

servir([
    'GET energies' => ['public', fn () => ['energies' => energies()]],
    'GET produits' => ['employe', fn () => ['produits' => lignes('SELECT * FROM Produit ORDER BY libelle')]],
    'GET cuves' => ['employe', fn () => ['cuves' => lignes('SELECT c.nom, s.stock, s.stock_max FROM StockCarburant s JOIN Carburant c USING (car_id) ORDER BY c.car_id')]],
]);
