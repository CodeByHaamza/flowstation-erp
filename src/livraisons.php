<?php
declare(strict_types=1);

/* Les réapprovisionnements : inactif (sans date), à venir, actif (dans deux jours ou moins), puis terminé. */

const PREAVIS_JOURS = 2;
const HEURE_LIVRAISON = 6;
const SEUIL_COMMANDE = 0.20;

function jour(string $decalage, string $depuis = 'today'): string
{
    return date('Y-m-d', strtotime($decalage, strtotime($depuis)));
}

function etat_pour(?string $date): string
{
    return $date === null ? 'inactif' : ($date <= jour('+' . PREAVIS_JOURS . ' days') ? 'actif' : 'a_venir');
}

/**
 * Fait avancer les commandes : active celles qui approchent, livre celles du jour, programme les suivantes.
 * Les lignes sont verrouillées : deux pages ouvertes en même temps ne livrent pas deux fois.
 */
function avancer_livraisons(): void
{
    en_transaction(function () {
        requete("UPDATE Reapprovisionnement SET etat = 'actif' WHERE etat = 'a_venir' AND date <= ?", [jour('+' . PREAVIS_JOURS . ' days')]);
        $dernier = (int) date('H') >= HEURE_LIVRAISON ? jour('today') : jour('-1 day');
        foreach (lignes("SELECT * FROM Reapprovisionnement WHERE etat = 'actif' AND date <= ? FOR UPDATE", [$dernier]) as $commande) {
            $id = $commande['rea_id'];
            requete("UPDATE Reapprovisionnement SET etat = 'termine' WHERE rea_id = ?", [$id]);
            requete('UPDATE StockCarburant s JOIN ContenuReapproCarbu c USING (car_id) SET s.stock = LEAST(s.stock + c.ltr, s.stock_max) WHERE c.rea_id = ?', [$id]);
            requete('UPDATE Produit p JOIN ContenuReappro c USING (pro_id) SET p.stock = p.stock + c.qte WHERE c.rea_id = ?', [$id]);
            if ($commande['intervalle_jours'] > 0) {
                $date = $commande['date'];
                do {
                    $date = jour("+{$commande['intervalle_jours']} days", $date);
                } while ($date <= $dernier);
                $suivante = creer_livraison($date, (int) $commande['intervalle_jours']);
                requete('INSERT INTO ContenuReappro (rea_id, pro_id, qte) SELECT ?, pro_id, qte FROM ContenuReappro WHERE rea_id = ?', [$suivante, $id]);
                requete('INSERT INTO ContenuReapproCarbu (rea_id, car_id, ltr) SELECT ?, car_id, ltr FROM ContenuReapproCarbu WHERE rea_id = ?', [$suivante, $id]);
            }
        }
    });
}

function creer_livraison(?string $date, ?int $intervalle): int
{
    requete('INSERT INTO Reapprovisionnement (date, etat, intervalle_jours) VALUES (?, ?, ?)', [$date, etat_pour($date), $intervalle]);
    return (int) db()->lastInsertId();
}

/** Remplace le contenu d'une commande. Une quantité nulle retire l'article. */
function remplir_livraison(int $id, array $articles): void
{
    requete('DELETE FROM ContenuReappro WHERE rea_id = ?', [$id]);
    requete('DELETE FROM ContenuReapproCarbu WHERE rea_id = ?', [$id]);
    foreach ($articles as $article) {
        $quantite = $article->nombre('quantite', 0);
        if ($quantite <= 0) {
            continue;
        }
        try {
            if ($article->choix('type', ['produit', 'carburant']) === 'produit') {
                requete('INSERT INTO ContenuReappro (rea_id, pro_id, qte) VALUES (?, ?, ?)', [$id, $article->obligatoire('id', 6), max(1, (int) $quantite)]);
            } else {
                requete('INSERT INTO ContenuReapproCarbu (rea_id, car_id, ltr) VALUES (?, ?, ?)', [$id, $article->entier('id'), $quantite]);
            }
        } catch (PDOException $erreur) {
            throw $erreur->getCode() === '23000' ? new Refus('Un article de la commande n\'existe pas, ou y figure deux fois.') : $erreur;
        }
    }
}

/** Commande de quoi remplir chaque cuve presque vide, sauf si une commande est déjà en route. Rend les messages à afficher. */
function commander_si_besoin(): array
{
    return en_transaction(function () {
        $alertes = [];
        $cuves = lignes('SELECT c.nom, s.* FROM StockCarburant s JOIN Carburant c USING (car_id) WHERE s.stock <= s.stock_max * ? FOR UPDATE', [SEUIL_COMMANDE]);
        foreach ($cuves as $cuve) {
            $en_route = ligne(
                "SELECT 1 FROM Reapprovisionnement r JOIN ContenuReapproCarbu c USING (rea_id) WHERE c.car_id = ? AND r.etat IN ('a_venir', 'actif') LIMIT 1",
                [$cuve['car_id']]
            );
            if ($en_route === null) {
                $date = jour('+1 week');
                $litres = $cuve['stock_max'] - $cuve['stock'];
                requete('INSERT INTO ContenuReapproCarbu (rea_id, car_id, ltr) VALUES (?, ?, ?)', [creer_livraison($date, null), $cuve['car_id'], $litres]);
                $alertes[] = sprintf('%s : plus que %.0f L. Une livraison de %.0f L est commandée pour le %s.', $cuve['nom'], $cuve['stock'], $litres, date('d/m', strtotime($date)));
            }
        }
        return $alertes;
    });
}
