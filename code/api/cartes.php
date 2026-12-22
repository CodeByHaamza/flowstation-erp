<?php
declare(strict_types=1);

require __DIR__ . '/../../src/bootstrap.php';
require __DIR__ . '/../../src/ventes.php';

const PRIX_REEDITION = 10.0;

function client(Saisie $s): array
{
    $email = $s->obligatoire('email');
    $telephone = $s->obligatoire('tel', 10);
    if (!filter_var($email, FILTER_VALIDATE_EMAIL) || !preg_match('/^\d{10}$/', $telephone)) {
        throw new Refus('L\'adresse ou le numéro de téléphone est invalide.');
    }
    return [$s->obligatoire('nom', 80), $s->obligatoire('prenom', 80), $email, $telephone];
}

servir([
    /* La borne vérifie qu'une carte existe avant de demander son code. */
    'GET etat' => ['public', fn (Saisie $s) => ['sans_code' => carte($s->entier('carte'))['code'] === null]],

    'GET consulter' => ['employe', function (Saisie $s) {
        $id = $s->entier('carte');
        $carte = carte($id);
        return [
            'nom' => "{$carte['prenom']} {$carte['nom']}",
            'solde' => (float) $carte['credit'],
            'dernier_apport' => ligne('SELECT montant, date FROM HistoriqueApports WHERE cce_id = ? ORDER BY ha_id DESC LIMIT 1', [$id]),
            'ventes' => lignes('SELECT date, heure, prix, type_paiement FROM TransactionsJours WHERE cce_id = ? ORDER BY tran_id DESC LIMIT 100', [$id]),
        ];
    }],
    'POST creer' => ['employe', fn (Saisie $s) => creer_carte($s->entier('carte'), client($s))],
    'POST chercher' => ['employe', fn (Saisie $s) => ['carte' => ligne(
        'SELECT cce_id FROM CCE WHERE nom = ? AND prenom = ? AND email = ? AND tel = ? LIMIT 1',
        client($s)
    )['cce_id'] ?? throw new Refus('Aucun client ne correspond à ces informations.', 404)]],

    /* Les 10 € et le changement de carte vont ensemble : l'un ne peut pas être enregistré sans l'autre. */
    'POST remplacer' => ['employe', function (Saisie $s) {
        paiement_retenu('cb', PRIX_REEDITION);
        [$ancienne, $nouvelle] = [$s->entier('ancienne'), $s->entier('nouvelle')];
        en_transaction(function () use ($ancienne, $nouvelle) {
            remplacer_carte($ancienne, $nouvelle);
            ecrire_vente([['type' => 'service', 'montant' => PRIX_REEDITION]], ['cb' => PRIX_REEDITION], caisse: 1, note: 'Réédition de carte');
        });
        unset($_SESSION['paiements']);
    }],

    'POST definir_code' => ['employe', function (Saisie $s) {
        $code = $s->texte('code', 4);
        if (!preg_match('/^\d{4}$/', $code)) {
            throw new Refus('Le code doit avoir quatre chiffres.');
        }
        $id = $s->entier('carte');
        carte($id);
        if (requete('UPDATE CCE SET code = ? WHERE cce_id = ? AND code IS NULL', [password_hash($code, PASSWORD_DEFAULT), $id])->rowCount() === 0) {
            throw new Refus('Cette carte a déjà un code.', 409);
        }
    }],
    'POST verifier' => ['employe', function (Saisie $s) {
        carte_avec_code($s->entier('carte'), $s->texte('code', 4));
    }],

    /* Le terminal de la caisse : le code et le solde sont vérifiés ici, le débit se fait avec la vente. */
    'POST autoriser' => ['employe', function (Saisie $s) {
        $id = $s->entier('carte');
        $montant = $s->nombre('montant');
        if (carte_avec_code($id, $s->texte('code', 4))['credit'] < $montant) {
            throw new Refus('Solde insuffisant.', 422, 'solde');
        }
        retenir_paiement('cce', $montant, $id);
    }],

    /* Le terminal seul (views/client/tpe.php), sans vente derrière. */
    'POST crediter' => ['employe', function (Saisie $s) {
        $id = $s->entier('carte');
        carte_avec_code($id, $s->texte('code', 4));
        return recharger_carte($id, $s->nombre('montant'));
    }],
    'POST debiter' => ['employe', function (Saisie $s) {
        $id = $s->entier('carte');
        carte_avec_code($id, $s->texte('code', 4));
        return ['solde' => debiter_carte($id, $s->nombre('montant'))];
    }],
]);
