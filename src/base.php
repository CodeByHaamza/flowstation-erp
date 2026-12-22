<?php
declare(strict_types=1);

function db(): PDO
{
    static $pdo = null;
    return $pdo ??= new PDO(
        sprintf(
            'mysql:host=%s;port=%s;dbname=%s;charset=utf8mb4',
            getenv('DB_HOST') ?: 'db',
            getenv('DB_PORT') ?: '3306',
            getenv('DB_NAME') ?: 'flowstation'
        ),
        getenv('DB_USER') ?: 'flowstation',
        getenv('DB_PASS') === false ? 'flowstation' : getenv('DB_PASS'),
        [PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC, PDO::ATTR_EMULATE_PREPARES => false]
    );
}

function requete(string $sql, array $valeurs = []): PDOStatement
{
    $requete = db()->prepare($sql);
    $requete->execute($valeurs);
    return $requete;
}

function lignes(string $sql, array $valeurs = []): array
{
    return requete($sql, $valeurs)->fetchAll();
}

function ligne(string $sql, array $valeurs = []): ?array
{
    return requete($sql, $valeurs)->fetch() ?: null;
}

/** Tout réussit, ou rien n'est écrit. */
function en_transaction(callable $travail): mixed
{
    db()->beginTransaction();
    try {
        $resultat = $travail();
        db()->commit();
        return $resultat;
    } catch (Throwable $erreur) {
        db()->rollBack();
        throw $erreur;
    }
}

function maintenant(): string
{
    return date('Y-m-d H:i:s');
}
