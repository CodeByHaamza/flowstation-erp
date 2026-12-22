<?php
declare(strict_types=1);

require __DIR__ . '/../../src/bootstrap.php';

servir([
    'POST ouvrir' => ['public', function (Saisie $s) {
        $id = filter_var($s->texte('identifiant'), FILTER_VALIDATE_INT);
        $compte = $id === false ? null : verifier_secret('UserSIG', $id, $s->texte('mot_de_passe'));
        if ($compte === null) {
            throw new Refus('Identifiant ou mot de passe incorrect.', 403);
        }
        session_regenerate_id(true);
        $_SESSION = ['user_id' => $compte['user_id'], 'nom' => $compte['nom']];
        return ['nom' => $compte['nom']];
    }],
    'POST fermer' => ['public', function () {
        $_SESSION = [];
        session_destroy();
    }],
]);
