<?php
declare(strict_types=1);

require __DIR__ . '/../../src/bootstrap.php';
require __DIR__ . '/../../src/ventes.php';
require __DIR__ . '/../../src/banque.php';

/*
 * L'automate ouvert jour et nuit, sans employé. Le client paie d'abord : le serveur retient l'énergie choisie, le moyen
 * de paiement et un plafond dans la session. Il est débité à la fin, de ce qu'il a vraiment pris.
 */

/** Ce que le client peut prendre au plus : son plafond, et ce qui reste dans la cuve. */
function quantite_maximale(array $plein, array $energie): float
{
    $payable = floor($plein['plafond'] / $energie['prix'] * 100) / 100;
    return isset($energie['stock']) ? min($payable, (float) $energie['stock']) : $payable;
}

servir([
    'POST payer' => ['public', function (Saisie $s) {
        $type = $s->choix('type', array_keys(ENERGIES));
        $energie = energie($type, $s->entier('id'));
        if (isset($energie['stock']) && $energie['stock'] <= $energie['stock_max'] * SEUIL_AUTOMATE) {
            throw new Refus('Ce carburant est épuisé.', 422, 'cuve');
        }
        $moyen = $s->choix('moyen', ['cb', 'cce']);
        $carte = null;
        if ($moyen === 'cb') {
            $plafond = autorisation_bancaire($s->texte('code', 4));
        } else {
            $carte = $s->entier('carte');
            $plafond = (float) carte_avec_code($carte, $s->texte('code', 4))['credit'];
            if ($plafond < $energie['prix']) {
                throw new Refus('Solde insuffisant.', 422, 'solde');
            }
        }
        $_SESSION['plein'] = ['type' => $type, 'id' => $energie['id'], 'moyen' => $moyen, 'carte' => $carte, 'plafond' => $plafond, 'expire' => time() + 1800];
    }],

    'GET plein' => ['public', function () {
        $plein = $_SESSION['plein'] ?? null;
        if ($plein === null || $plein['expire'] < time()) {
            return ['plein' => null];
        }
        $energie = energie($plein['type'], $plein['id']);
        return ['plein' => ['type' => $plein['type'], 'id' => $plein['id'], 'nom' => $energie['nom'], 'prix' => (float) $energie['prix'],
            'rapide' => ($energie['Type'] ?? '') === 'Rapide', 'maximum' => quantite_maximale($plein, $energie)]];
    }],

    'POST terminer' => ['public', function (Saisie $s) {
        $plein = $_SESSION['plein'] ?? null;
        if ($plein === null || $plein['expire'] < time()) {
            throw new Refus('Payez avant de vous servir.', 402, 'paiement');
        }
        $energie = energie($plein['type'], $plein['id']);
        $quantite = min($s->nombre('quantite', 0.01, 1000), quantite_maximale($plein, $energie));
        $ligne = ['type' => $plein['type'], 'id' => $plein['id'], 'quantite' => $quantite, 'montant' => round($quantite * $energie['prix'], 2), 'servi' => false];
        $borne = $plein['type'] === 'carburant' ? 1 : ($energie['Type'] === 'Rapide' ? BORNE_RAPIDE : BORNE_LENTE);
        en_transaction(fn () => ecrire_vente([$ligne], [$plein['moyen'] => $ligne['montant']], pompe: $borne, carte: $plein['carte']));
        unset($_SESSION['plein']);
        return ['nom' => $energie['nom'], 'quantite' => $quantite, 'prix' => (float) $energie['prix'], 'montant' => $ligne['montant']];
    }],
]);
