<?php
/**
 * code/db.php — Connexion centralisée à la base de données via variables d'environnement
 */

$host     = getenv('DB_HOST') ?: 'db';
$port     = getenv('DB_PORT') ?: '3306';
$dbname   = getenv('DB_NAME') ?: 'flowstation';
$username = getenv('DB_USER') ?: 'flowstation';
$password = getenv('DB_PASS') !== false ? getenv('DB_PASS') : 'flowstation';

try {
    $pdo = new PDO(
        sprintf('mysql:host=%s;port=%s;dbname=%s;charset=utf8mb4', $host, $port, $dbname),
        $username,
        $password,
        [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]
    );
} catch (PDOException $e) {
    error_log('FlowStation DB error: ' . $e->getMessage());
    http_response_code(500);
    if (getenv('APP_ENV') === 'development') {
        die('Erreur de connexion BDD : ' . $e->getMessage());
    }
    die('Erreur de connexion a la base de donnees.');
}
