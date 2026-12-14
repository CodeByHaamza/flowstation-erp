<?php
declare(strict_types=1);

require_once __DIR__ . '/../code/db.php';

$carburants = $pdo->query('SELECT COUNT(*) FROM Carburant')->fetchColumn();
$produits = $pdo->query('SELECT COUNT(*) FROM Produit')->fetchColumn();
$users = $pdo->query('SELECT COUNT(*) FROM UserSIG')->fetchColumn();
$cce = $pdo->query('SELECT COUNT(*) FROM CCE')->fetchColumn();

if ((int) $carburants < 1 || (int) $produits < 1 || (int) $users < 1 || (int) $cce < 1) {
    fwrite(STDERR, "FAIL: FlowStation seeded tables look incomplete\n");
    exit(1);
}

echo "OK: FlowStation ERP DB smoke test passed ($carburants fuels, $produits products, $users users, $cce CCE cards).\n";
