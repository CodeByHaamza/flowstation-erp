<?php
declare(strict_types=1);

const ESSAIS_MAX = 5;
const BLOCAGE_MINUTES = 10;

/* Où sont rangés les secrets : la table, sa clé et la colonne de l'empreinte. */
const SECRETS = ['UserSIG' => ['user_id', 'mdp'], 'CCE' => ['cce_id', 'code']];

function ouvrir_session(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }
    /* « Strict » : un autre site ne peut pas agir au nom d'un employé connecté. */
    session_start([
        'cookie_httponly' => true,
        'cookie_samesite' => 'Strict',
        'cookie_secure' => !empty($_SERVER['HTTPS']),
        'use_strict_mode' => true,
    ]);
}

function est_connecte(): bool
{
    ouvrir_session();
    return isset($_SESSION['user_id']);
}

/** Relu dans la base : un gérant à qui on retire son rôle le perd dès l'action suivante. */
function est_gerant(): bool
{
    static $gerant = null;
    return $gerant ??= est_connecte()
        && (bool) (ligne('SELECT is_gerant FROM UserSIG WHERE user_id = ?', [$_SESSION['user_id']])['is_gerant'] ?? false);
}

function exiger_page(string $role): void
{
    header("Content-Security-Policy: frame-ancestors 'self'");
    header('Cache-Control: no-store');
    if ($role === 'gerant' ? est_gerant() : est_connecte()) {
        return;
    }
    if (est_connecte()) {
        http_response_code(403);
        exit('Cette page est réservée au gérant.');
    }
    header('Location: ' . racine() . 'login.php');
    exit;
}

/** L'adresse de la racine du site, vue de la page en cours : « ../../ » par exemple. */
function racine(): string
{
    return str_repeat('../', substr_count($_SERVER['SCRIPT_NAME'], '/') - 1);
}

function e(?string $texte): string
{
    return htmlspecialchars($texte ?? '', ENT_QUOTES, 'UTF-8');
}

/**
 * Compare un mot de passe ou un code à son empreinte, et rend la ligne correspondante, ou null.
 * Trop d'erreurs bloquent le compte ou la carte un moment. La ligne est verrouillée : des essais simultanés comptent tous.
 */
function verifier_secret(string $table, int $id, string $secret): ?array
{
    [$cle, $colonne] = SECRETS[$table];
    [$ligne, $bloque] = en_transaction(function () use ($table, $cle, $colonne, $id, $secret) {
        $ligne = ligne("SELECT * FROM $table WHERE $cle = ? FOR UPDATE", [$id]);
        if ($ligne === null) {
            return [null, false];
        }
        if ($ligne['bloque_jusqu'] !== null && $ligne['bloque_jusqu'] > maintenant()) {
            return [null, true];
        }
        $juste = password_verify($secret, (string) $ligne[$colonne]);
        $essais = $juste ? 0 : $ligne['essais'] + 1;
        $bloque = $essais >= ESSAIS_MAX;
        requete("UPDATE $table SET essais = ?, bloque_jusqu = ? WHERE $cle = ?", [
            $bloque ? 0 : $essais,
            $bloque ? date('Y-m-d H:i:s', time() + BLOCAGE_MINUTES * 60) : null,
            $id,
        ]);
        return [$juste ? $ligne : null, $bloque];
    });
    if ($bloque) {
        throw new Refus('Trop d\'essais. Réessayez dans ' . BLOCAGE_MINUTES . ' minutes.', 429, 'bloque');
    }
    return $ligne;
}
