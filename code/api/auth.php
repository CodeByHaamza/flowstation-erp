<?php
/**
 * code/api/auth.php — Authentification utilisateur avec migration transparente bcrypt
 */

session_start();
require_once '../db.php';

$employe_names = [
    '1' => 'M. le Gérant',
    '2' => 'Patrick Sebastien',
    '3' => 'Will Smith',
    '4' => 'Johnny Joestar',
    '5' => 'Camille Durand',
];

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $identifiant = trim($_POST['identifiant'] ?? '');
    $password    = $_POST['password'] ?? '';

    $stmt = $pdo->prepare('SELECT * FROM UserSIG WHERE user_id = :id');
    $stmt->execute(['id' => $identifiant]);
    $user = $stmt->fetch();

    $authenticated = false;
    if ($user) {
        $stored = (string) $user['mdp'];
        if (str_starts_with($stored, '$2y$') || str_starts_with($stored, '$2a$') || str_starts_with($stored, '$argon2')) {
            $authenticated = password_verify($password, $stored);
        } elseif (hash_equals($stored, $password)) {
            $authenticated = true;
            $newHash = password_hash($password, PASSWORD_DEFAULT);
            $pdo->prepare('UPDATE UserSIG SET mdp = ? WHERE user_id = ?')->execute([$newHash, $user['user_id']]);
        }
    }

    if ($authenticated) {
        session_regenerate_id(true);
        $_SESSION['user_id']   = $user['user_id'];
        $_SESSION['is_gerant'] = $user['is_gerant'];
        $_SESSION['user_name'] = $employe_names[(string) $user['user_id']] ?? ('Employé #' . $user['user_id']);

        header('Location: ../views/interne/dashboard/dashboard.php');
        exit();
    }

    header('Location: ../login.php?error=1');
    exit();
}

header('Location: ../login.php');
exit();
