<?php
declare(strict_types=1);

require_once __DIR__ . '/cartes.php';

/* Les ventes, de la caisse comme de l'automate. Elles restent « en attente » jusqu'à ce que le gérant valide la journée. */

const ENERGIES = [
    'carburant' => ['table' => 'ContenuCarTran', 'cle' => 'car_id', 'unite' => 'L'],
    'electricite' => ['table' => 'ContenuElecTran', 'cle' => 'elec_id', 'unite' => 'kWh'],
];
const SEUIL_AUTOMATE = 0.10; /* Sous 10 % de la cuve, l'automate ne sert plus */
const BORNE_RAPIDE = 5;
const BORNE_LENTE = 13;

function energie(string $type, int $id): array
{
    $energie = $type === 'carburant'
        ? ligne(
            'SELECT c.car_id AS id, c.nom, c.prix, c.min_livrable, s.stock, s.stock_max
             FROM Carburant c JOIN StockCarburant s USING (car_id) WHERE c.car_id = ?',
            [$id]
        )
        : ligne("SELECT elec_id AS id, CONCAT('Charge ', LOWER(Type)) AS nom, Type, prix FROM ElectriciteTarif WHERE elec_id = ?", [$id]);
    return $energie ?? throw new Refus('Cette énergie n\'existe pas.', 404);
}

function energies(): array
{
    $liste = [];
    foreach (lignes('SELECT c.car_id AS id, c.nom, c.prix, c.min_livrable, s.stock, s.stock_max FROM Carburant c JOIN StockCarburant s USING (car_id) ORDER BY c.car_id') as $c) {
        $liste[] = ['type' => 'carburant', 'id' => $c['id'], 'nom' => $c['nom'], 'prix' => (float) $c['prix'], 'unite' => 'L',
            'minimum' => (float) $c['min_livrable'], 'disponible' => $c['stock'] > $c['stock_max'] * SEUIL_AUTOMATE];
    }
    foreach (lignes('SELECT elec_id, Type, prix FROM ElectriciteTarif ORDER BY elec_id') as $e) {
        $liste[] = ['type' => 'electricite', 'id' => $e['elec_id'], 'nom' => 'Charge ' . mb_strtolower($e['Type']), 'prix' => (float) $e['prix'],
            'unite' => 'kWh', 'minimum' => 0.0, 'disponible' => true];
    }
    return $liste;
}

/** Sort le carburant de la cuve, à condition qu'il y soit. */
function tirer_carburant(int $id, float $litres): void
{
    if (requete('UPDATE StockCarburant SET stock = stock - ? WHERE car_id = ? AND stock >= ?', [$litres, $id, $litres])->rowCount() === 0) {
        throw new Refus('Il ne reste pas assez de carburant dans la cuve.', 422, 'cuve');
    }
}

/**
 * Vérifie une ligne du panier et calcule son prix depuis la base. Le navigateur n'envoie jamais un prix qui fait foi.
 * Le montant tapé en caisse (« 20 € de SP98 ») est gardé s'il correspond à la quantité, au centilitre près.
 */
function ligne_verifiee(Saisie $saisie): array
{
    $type = $saisie->choix('type', ['produit', 'carburant', 'electricite']);
    if ($type === 'produit') {
        $produit = ligne('SELECT pro_id, libelle, prix FROM Produit WHERE code = ?', [$saisie->obligatoire('code', 40)])
            ?? throw new Refus('Un article du panier n\'existe plus.', 404);
        $quantite = $saisie->entier('quantite', 1, 999);
        return ['type' => $type, 'id' => $produit['pro_id'], 'nom' => $produit['libelle'], 'quantite' => $quantite,
            'montant' => round($quantite * $produit['prix'], 2)];
    }
    $energie = energie($type, $saisie->entier('id'));
    $quantite = $saisie->nombre('quantite', 0.01, 1000);
    $montant = round($quantite * $energie['prix'], 2);
    if ($saisie->fourni('montant')) {
        $annonce = $saisie->nombre('montant');
        if (abs($annonce - $quantite * $energie['prix']) > 0.01 + 0.005 * $energie['prix']) {
            throw new Refus("Le prix de « {$energie['nom']} » a changé : retirez la ligne et ajoutez-la de nouveau.", 409, 'prix');
        }
        $montant = $annonce;
    }
    return ['type' => $type, 'id' => $energie['id'], 'nom' => $energie['nom'], 'quantite' => $quantite, 'montant' => $montant,
        'servi' => $saisie->fourni('pompe')];
}

/**
 * Écrit une vente entière : la vente, ses lignes, les stocks et le débit de la carte. À appeler dans une transaction.
 *
 * @param array $lignes    rendues par ligne_verifiee()
 * @param array $paiements montant par moyen : ['cb' => 20.0, 'cce' => 10.0, 'especes' => 5.0]
 */
function ecrire_vente(array $lignes, array $paiements, ?int $caisse = null, ?int $pompe = null, ?int $carte = null, ?string $note = null): int
{
    $total = round(array_sum(array_column($lignes, 'montant')), 2);
    $paiements = array_filter($paiements, fn ($montant) => $montant > 0);
    if (abs($total - array_sum($paiements)) > 0.005) {
        throw new Refus(sprintf('Le total est de %.2f € : les paiements ne correspondent pas.', $total), 409, 'total');
    }
    if (isset($paiements['cce'])) {
        $energie = array_sum(array_column(array_filter($lignes, fn ($l) => $l['type'] !== 'produit'), 'montant'));
        if ($carte === null || $paiements['cce'] > $energie + 0.005) {
            throw new Refus('La carte cliente ne paie que l\'énergie.');
        }
        debiter_carte($carte, $paiements['cce']);
    }

    $noms = ['cb' => 'CB', 'cce' => 'CCE', 'especes' => 'ESPECE'];
    $mixte = count($paiements) > 1;
    $detail = $mixte
        ? implode(' + ', array_map(fn ($moyen, $m) => sprintf('%s %.2f €', $noms[$moyen], $m), array_keys($paiements), $paiements))
        : null;
    requete(
        'INSERT INTO TransactionsJours (date, heure, num_caisse, num_pompe, type_paiement, prix, cce_id, detail_paiement, note)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [date('Y-m-d'), date('H:i:s'), $caisse, $pompe, $mixte ? 'MIXTE' : $noms[array_key_first($paiements) ?? 'cb'], $total, $carte, $detail, $note]
    );
    $vente = (int) db()->lastInsertId();
    /* Le stock d'abord, et toujours dans le même ordre : deux caisses qui vendent les mêmes articles ne se bloquent pas l'une l'autre. */
    usort($lignes, fn ($a, $b) => [$a['type'], $a['id'] ?? 0] <=> [$b['type'], $b['id'] ?? 0]);
    foreach ($lignes as $l) {
        if ($l['type'] === 'produit') {
            requete('UPDATE Produit SET stock = GREATEST(stock - ?, 0) WHERE pro_id = ?', [$l['quantite'], $l['id']]);
            requete('INSERT INTO ContenuProTran (tran_id, pro_id, qte, montant) VALUES (?, ?, ?, ?)', [$vente, $l['id'], $l['quantite'], $l['montant']]);
        } elseif ($l['type'] !== 'service') {
            if ($l['type'] === 'carburant' && !$l['servi']) {
                tirer_carburant($l['id'], $l['quantite']);
            }
            ['table' => $table, 'cle' => $cle] = ENERGIES[$l['type']];
            requete("INSERT INTO $table (tran_id, $cle, qte, montant) VALUES (?, ?, ?, ?)", [$vente, $l['id'], $l['quantite'], $l['montant']]);
        }
    }
    return $vente;
}

/* ------------------------------------------------- paiements acceptés par le terminal */

/** Le terminal a accepté un paiement : la session le garde jusqu'à la vente, dix minutes au plus. */
function retenir_paiement(string $moyen, float $montant, ?int $carte = null): void
{
    $_SESSION['paiements'][$moyen] = ['montant' => $montant, 'carte' => $carte, 'expire' => time() + 600];
}

function paiement_retenu(string $moyen, float $montant): array
{
    $paiement = $_SESSION['paiements'][$moyen] ?? null;
    if ($paiement === null || $paiement['expire'] < time() || abs($paiement['montant'] - $montant) > 0.005) {
        throw new Refus('Ce paiement n\'a pas été accepté par le terminal.', 402, 'paiement');
    }
    return $paiement;
}

/** Une vente à la caisse. Les paiements par carte doivent avoir été acceptés par le terminal, pour ce montant exact. */
function encaisser(Saisie $saisie): array
{
    $lignes = array_map(ligne_verifiee(...), $saisie->liste('panier'));
    if ($lignes === []) {
        throw new Refus('Le panier est vide.');
    }
    $repartition = $saisie->objet('paiements');
    $paiements = [];
    foreach (['cb', 'cce', 'especes'] as $moyen) {
        $paiements[$moyen] = $repartition->fourni($moyen) ? $repartition->nombre($moyen, 0) : 0.0;
    }
    if ($paiements['cb'] > 0) {
        paiement_retenu('cb', $paiements['cb']);
    }
    $carte = $paiements['cce'] > 0 ? paiement_retenu('cce', $paiements['cce'])['carte'] : null;
    $pompe = $saisie->fourni('pompe') ? $saisie->entier('pompe', 1, 14) : null;
    $vente = en_transaction(fn () => ecrire_vente($lignes, $paiements, 1, $pompe, $carte));
    unset($_SESSION['paiements']);
    return ['vente' => $vente];
}

/* ------------------------------------------------------------------ lecture */

/** Le contenu de plusieurs ventes, en une seule requête. */
function contenu_des_ventes(array $ids): array
{
    if ($ids === []) {
        return [];
    }
    $places = implode(',', array_fill(0, count($ids), '?'));
    $contenu = [];
    foreach (lignes(
        "SELECT x.tran_id, c.nom, x.qte, 'L' AS unite, x.montant FROM ContenuCarTran x JOIN Carburant c USING (car_id) WHERE x.tran_id IN ($places)
         UNION ALL
         SELECT x.tran_id, CONCAT('Charge ', LOWER(e.Type)), x.qte, 'kWh', x.montant FROM ContenuElecTran x JOIN ElectriciteTarif e USING (elec_id) WHERE x.tran_id IN ($places)
         UNION ALL
         SELECT x.tran_id, p.libelle, x.qte, '', x.montant FROM ContenuProTran x JOIN Produit p USING (pro_id) WHERE x.tran_id IN ($places)",
        [...$ids, ...$ids, ...$ids]
    ) as $l) {
        $contenu[$l['tran_id']][] = $l;
    }
    return $contenu;
}

/** Complète chaque vente avec ses lignes et leur résumé : « 12.5 L SP98, 2 x Café ». */
function avec_contenu(array $ventes): array
{
    $contenu = contenu_des_ventes(array_column($ventes, 'tran_id'));
    return array_map(function (array $vente) use ($contenu) {
        $vente['lignes'] = $contenu[$vente['tran_id']] ?? [];
        $resume = array_map(fn ($l) => $l['unite'] === '' ? (int) $l['qte'] . " x {$l['nom']}" : (float) $l['qte'] . " {$l['unite']} {$l['nom']}", $vente['lignes']);
        $vente['details'] = implode(', ', [...$resume, ...array_filter([$vente['note']])]);
        return $vente;
    }, $ventes);
}

function ventes_du_jour(Saisie $filtres): array
{
    $ou = ['date = ?'];
    $valeurs = [date('Y-m-d')];
    foreach (['heure_min' => 'heure >= ?', 'heure_max' => 'heure <= ?', 'montant_min' => 'prix >= ?', 'montant_max' => 'prix <= ?',
        'type_paiement' => 'type_paiement = ?', 'num_caisse' => 'num_caisse = ?', 'num_pompe' => 'num_pompe = ?'] as $filtre => $condition) {
        if ($filtres->fourni($filtre)) {
            $ou[] = $condition;
            $valeurs[] = $filtres->texte($filtre, 20);
        }
    }
    $ventes = lignes('SELECT * FROM TransactionsJours WHERE ' . implode(' AND ', $ou) . ' ORDER BY heure DESC, tran_id DESC', $valeurs);
    return array_map(fn ($v) => array_diff_key($v, ['lignes' => 1, 'cce_id' => 1]), avec_contenu($ventes));
}

/** Un relevé par journée à valider, et celui du jour déjà validé. */
function releves(): array
{
    $releves = [];
    foreach (avec_contenu(lignes("SELECT * FROM TransactionsJours WHERE statut = 'attente' OR date = ? ORDER BY date DESC, statut, heure DESC, tran_id DESC", [date('Y-m-d')])) as $vente) {
        $releve = &$releves["{$vente['date']} {$vente['statut']}"];
        $releve ??= ['date' => $vente['date'], 'statut' => $vente['statut'], 'total' => 0.0, 'energies' => [], 'ventes' => []];
        $releve['total'] = round($releve['total'] + $vente['prix'], 2);
        foreach ($vente['lignes'] as $l) {
            if ($l['unite'] !== '') {
                $energie = &$releve['energies'][$l['nom']];
                $energie ??= ['nom' => $l['nom'], 'unite' => $l['unite'], 'quantite' => 0.0, 'montant' => 0.0];
                $energie['quantite'] = round($energie['quantite'] + $l['qte'], 2);
                $energie['montant'] = round($energie['montant'] + $l['montant'], 2);
                unset($energie);
            }
        }
        $releve['ventes'][] = ['heure' => $vente['heure'], 'type_paiement' => $vente['type_paiement'], 'prix' => $vente['prix'], 'details' => $vente['details']];
        unset($releve);
    }
    return array_values(array_map(fn ($r) => ['energies' => array_values($r['energies'])] + $r, $releves));
}
