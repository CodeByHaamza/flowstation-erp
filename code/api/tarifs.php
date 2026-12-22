<?php
declare(strict_types=1);

require __DIR__ . '/../../src/bootstrap.php';
require __DIR__ . '/../../src/ventes.php';

const TARIFS = ['carburant' => ['Carburant', 'car_id'], 'electricite' => ['ElectriciteTarif', 'elec_id'], 'produit' => ['Produit', 'pro_id']];

servir([
    'GET articles' => ['gerant', fn () => ['articles' => lignes(
        "SELECT * FROM (
            SELECT 1 AS rang, 'carburant' AS type, car_id AS id, nom, prix, min_livrable AS minimum, '⛽' AS emoji, NULL AS stock FROM Carburant
            UNION ALL SELECT 2, 'electricite', elec_id, CONCAT('Charge ', LOWER(Type)), prix, NULL, '⚡', NULL FROM ElectriciteTarif
            UNION ALL SELECT 3, 'produit', pro_id, libelle, prix, NULL, COALESCE(emoji, '📦'), stock FROM Produit
        ) articles ORDER BY rang, nom"
    )]],

    'POST prix' => ['gerant', function (Saisie $s) {
        [$table, $cle] = TARIFS[$s->choix('type', array_keys(TARIFS))];
        $id = $s->obligatoire('id', 6);
        if (ligne("SELECT 1 FROM $table WHERE $cle = ?", [$id]) === null) {
            throw new Refus('Cet article n\'existe pas.', 404);
        }
        requete("UPDATE $table SET prix = ? WHERE $cle = ?", [$s->nombre('prix', 0.01, 10_000), $id]);
        if ($table === 'Carburant' && $s->fourni('minimum')) {
            requete('UPDATE Carburant SET min_livrable = ? WHERE car_id = ?', [$s->nombre('minimum', 0, 100), $id]);
        }
    }],

    'POST produit' => ['gerant', function (Saisie $s) {
        $code = $s->texte('code', 40);
        en_transaction(function () use ($s, $code) {
            if ($code === '') {
                $code = str_pad((string) (1 + ligne("SELECT MAX(CAST(code AS UNSIGNED)) AS dernier FROM Produit WHERE code REGEXP '^[0-9]+$' FOR UPDATE")['dernier']), 4, '0', STR_PAD_LEFT);
            } elseif (ligne('SELECT 1 FROM Produit WHERE code = ?', [$code]) !== null) {
                throw new Refus("Le code $code est déjà pris.");
            }
            requete('INSERT INTO Produit (pro_id, libelle, code, prix, emoji) VALUES (?, ?, ?, ?, ?)', [
                strtoupper(bin2hex(random_bytes(3))), $s->obligatoire('nom', 80), $code, $s->nombre('prix', 0.01, 10_000), $s->texte('emoji', 10) ?: '📦',
            ]);
        });
    }],

    'GET fidelite' => ['employe', fn () => [
        'minimum' => minimum_recharge(),
        'paliers' => lignes('SELECT tranche, bonus FROM BonusCCE ORDER BY tranche'),
        'supprimes' => lignes('SELECT tranche, MAX(bonus) AS bonus FROM DeleteBonusCCE WHERE tranche NOT IN (SELECT tranche FROM BonusCCE) GROUP BY tranche ORDER BY tranche'),
    ]],
    'POST minimum' => ['gerant', fn (Saisie $s) => requete(
        "INSERT INTO Parametre (cle, valeur) VALUES ('minimum_recharge', ?) ON DUPLICATE KEY UPDATE valeur = VALUES(valeur)",
        [$s->nombre('minimum', 0.01, 1000)]
    )],

    /* Un palier retiré passe dans la corbeille par le déclencheur de la base ; un palier remis en sort. */
    'POST paliers' => ['gerant', function (Saisie $s) {
        $paliers = [];
        foreach ($s->liste('paliers', 50) as $palier) {
            $paliers[$palier->entier('tranche', 1, 10_000)] = $palier->entier('bonus', 0, 10_000);
        }
        en_transaction(function () use ($paliers) {
            foreach (lignes('SELECT tranche FROM BonusCCE FOR UPDATE') as ['tranche' => $tranche]) {
                if (!isset($paliers[$tranche])) {
                    requete('DELETE FROM BonusCCE WHERE tranche = ?', [$tranche]);
                }
            }
            foreach ($paliers as $tranche => $bonus) {
                requete('INSERT INTO BonusCCE (tranche, bonus) VALUES (?, ?) ON DUPLICATE KEY UPDATE bonus = VALUES(bonus)', [$tranche, $bonus]);
            }
            requete('DELETE FROM DeleteBonusCCE WHERE tranche IN (SELECT tranche FROM BonusCCE)');
        });
    }],
]);
