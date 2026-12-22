<?php
declare(strict_types=1);

/** Un refus prévu. Son message est écrit pour la personne devant l'écran. */
final class Refus extends RuntimeException
{
    public function __construct(string $message, public readonly int $statut = 422, public readonly string $motif = 'refus')
    {
        parent::__construct($message);
    }
}

function repondre(array $donnees, int $statut = 200): never
{
    http_response_code($statut);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    echo json_encode((object) $donnees, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
    exit;
}

/**
 * Fait tourner un fichier de l'API. Chaque action annonce sa méthode, qui y a droit et ce qu'elle fait :
 *
 *     servir(['POST archiver' => ['gerant', fn (Saisie $s) => ...]]);
 *
 * Les rôles sont « public », « employe » et « gerant ». Si l'action rend un tableau, c'est la réponse.
 */
function servir(array $actions): never
{
    try {
        ouvrir_session();
        $saisie = Saisie::recue();
        $methode = $_SERVER['REQUEST_METHOD'];
        $action = $actions["$methode {$saisie->texte('action', 40)}"] ?? null;
        if ($action === null) {
            throw new Refus('Action inconnue.', 404);
        }
        [$role, $travail] = $action;
        if ($methode !== 'GET') {
            exiger_meme_site();
        }
        if ($role !== 'public' && !est_connecte()) {
            throw new Refus('Connectez-vous d\'abord.', 401);
        }
        if ($role === 'gerant' && !est_gerant()) {
            throw new Refus('Cette action est réservée au gérant.', 403);
        }
        $reponse = $travail($saisie);
    } catch (Refus $refus) {
        repondre(['message' => $refus->getMessage(), 'motif' => $refus->motif], $refus->statut);
    } catch (Throwable $erreur) {
        error_log((string) $erreur); /* Le détail va dans le journal, jamais à l'écran */
        repondre(['message' => 'Le serveur a rencontré un problème.', 'motif' => 'panne'], 500);
    }
    repondre(is_array($reponse) ? $reponse : []);
}

/** Refuse une modification demandée depuis un autre site. */
function exiger_meme_site(): void
{
    $origine = $_SERVER['HTTP_ORIGIN'] ?? '';
    if ($origine !== '' && preg_replace('#^https?://#', '', $origine) !== ($_SERVER['HTTP_HOST'] ?? '')) {
        throw new Refus('Requête refusée.', 403);
    }
}

/** Ce que le navigateur envoie. Chaque lecture vérifie le type et les bornes. */
final class Saisie
{
    private function __construct(private readonly array $valeurs)
    {
    }

    public static function recue(): self
    {
        $corps = str_starts_with($_SERVER['CONTENT_TYPE'] ?? '', 'application/json')
            ? json_decode(file_get_contents('php://input'), true)
            : $_POST;
        return new self((is_array($corps) ? $corps : []) + $_GET);
    }

    public static function de(mixed $valeurs): self
    {
        return new self(is_array($valeurs) ? $valeurs : []);
    }

    public function texte(string $nom, int $longueur = 255): string
    {
        $valeur = $this->valeurs[$nom] ?? '';
        if (!is_scalar($valeur) || mb_strlen((string) $valeur) > $longueur) {
            throw new Refus("Le champ « $nom » est invalide.");
        }
        return trim((string) $valeur);
    }

    public function obligatoire(string $nom, int $longueur = 255): string
    {
        $texte = $this->texte($nom, $longueur);
        return $texte !== '' ? $texte : throw new Refus('Remplissez tous les champs.');
    }

    public function choix(string $nom, array $possibles): string
    {
        $texte = $this->texte($nom);
        return in_array($texte, $possibles, true) ? $texte : throw new Refus("Le champ « $nom » est invalide.");
    }

    public function entier(string $nom, int $min = 1, int $max = 2_000_000_000): int
    {
        $valeur = filter_var($this->valeurs[$nom] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => $min, 'max_range' => $max]]);
        return $valeur !== false ? $valeur : throw new Refus("Le champ « $nom » est invalide.");
    }

    /** Un nombre à deux décimales : un prix, des litres ou des kWh. */
    public function nombre(string $nom, float $min = 0.01, float $max = 100_000): float
    {
        $valeur = filter_var($this->valeurs[$nom] ?? null, FILTER_VALIDATE_FLOAT);
        $valeur = $valeur === false ? null : round($valeur, 2);
        return $valeur !== null && $valeur >= $min && $valeur <= $max ? $valeur : throw new Refus("Le champ « $nom » est invalide.");
    }

    public function date(string $nom): string
    {
        $texte = $this->texte($nom);
        $date = DateTimeImmutable::createFromFormat('!Y-m-d', $texte);
        return $date && $date->format('Y-m-d') === $texte ? $texte : throw new Refus('La date est invalide.');
    }

    public function fourni(string $nom): bool
    {
        return isset($this->valeurs[$nom]) && $this->valeurs[$nom] !== '';
    }

    public function objet(string $nom): self
    {
        return self::de($this->valeurs[$nom] ?? null);
    }

    /** @return list<Saisie> */
    public function liste(string $nom, int $max = 200): array
    {
        $valeurs = $this->valeurs[$nom] ?? [];
        if (!is_array($valeurs) || count($valeurs) > $max) {
            throw new Refus("Le champ « $nom » est invalide.");
        }
        return array_map(self::de(...), array_values($valeurs));
    }
}
