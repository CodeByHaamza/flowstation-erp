<?php

function require_auth(): void
{
    if (session_status() === PHP_SESSION_NONE) {
        session_start();
    }
    if (empty($_SESSION['user_id'])) {
        http_response_code(403);
        echo json_encode(['status' => 'error', 'success' => false, 'message' => 'Authentification requise.']);
        exit;
    }
}

function require_gerant(): void
{
    require_auth();
    if (empty($_SESSION['is_gerant']) || (int) $_SESSION['is_gerant'] !== 1) {
        http_response_code(403);
        echo json_encode(['status' => 'error', 'success' => false, 'message' => 'Accès réservé au gérant.']);
        exit;
    }
}
