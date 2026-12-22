<?php
declare(strict_types=1);

/* Les cartes clients (CCE) : un solde prépayé, protégé par un code à quatre chiffres. */

function carte(int $id): array
{
    return ligne('SELECT * FROM CCE WHERE cce_id = ?', [$id]) ?? throw new Refus('Carte introuvable.', 404, 'inconnue');
}

function carte_avec_code(int $id, string $code): array
{
    carte($id);
    return verifier_secret('CCE', $id, $code) ?? throw new Refus('Code incorrect.', 403, 'code');
}

/** Le solde est comparé et débité par la même requête : deux paiements simultanés ne peuvent pas le dépasser. */
function debiter_carte(int $id, float $montant): float
{
    if (requete('UPDATE CCE SET credit = credit - ? WHERE cce_id = ? AND credit >= ?', [$montant, $id, $montant])->rowCount() === 0) {
        throw new Refus('Solde insuffisant.', 422, 'solde');
    }
    return (float) carte($id)['credit'];
}

function minimum_recharge(): float
{
    return (float) (ligne("SELECT valeur FROM Parametre WHERE cle = 'minimum_recharge'")['valeur'] ?? 10);
}

/** Ajoute le montant et le bonus du plus haut palier atteint. */
function recharger_carte(int $id, float $montant): array
{
    $minimum = minimum_recharge();
    if ($montant < $minimum) {
        throw new Refus(sprintf('Le minimum est de %s €.', number_format($minimum, 2, ',', ' ')), 422, 'minimum');
    }
    return en_transaction(function () use ($id, $montant) {
        $bonus = (float) (ligne('SELECT bonus FROM BonusCCE WHERE tranche <= ? ORDER BY tranche DESC LIMIT 1', [$montant])['bonus'] ?? 0);
        requete('UPDATE CCE SET credit = credit + ? WHERE cce_id = ?', [$montant + $bonus, $id]);
        requete('INSERT INTO HistoriqueApports (cce_id, montant, date) VALUES (?, ?, ?)', [$id, $montant, date('Y-m-d')]);
        requete(
            'INSERT INTO ApportsCredits (cce_id, points_ajout, date) VALUES (?, ?, ?)
             ON DUPLICATE KEY UPDATE points_ajout = points_ajout + VALUES(points_ajout), date = VALUES(date)',
            [$id, $montant, date('Y-m-d')]
        );
        return ['solde' => (float) carte($id)['credit'], 'bonus' => $bonus];
    });
}

function creer_carte(int $id, array $client): void
{
    try {
        requete('INSERT INTO CCE (cce_id, nom, prenom, email, tel, credit) VALUES (?, ?, ?, ?, ?, 0)', [$id, ...$client]);
    } catch (PDOException $erreur) {
        throw $erreur->getCode() === '23000' ? new Refus("La carte n° $id existe déjà.") : $erreur;
    }
}

/** Remplace une carte perdue. Changer son numéro suffit : le solde suit, et l'historique suit par les clés étrangères. */
function remplacer_carte(int $ancienne, int $nouvelle): void
{
    if (ligne('SELECT 1 FROM CCE WHERE cce_id = ?', [$nouvelle]) !== null) {
        throw new Refus("La carte n° $nouvelle existe déjà.");
    }
    carte($ancienne);
    requete('UPDATE CCE SET cce_id = ?, code = NULL, essais = 0, bloque_jusqu = NULL WHERE cce_id = ?', [$nouvelle, $ancienne]);
}
