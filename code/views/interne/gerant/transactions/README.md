# Module Transactions (Gérant) — Vue étendue de l'activité

## Description

Le module `transactions/` dans l'espace gérant offre une **vue complète et détaillée de toutes les transactions** de la station. Il s'appuie sur les mêmes données que le module employé, mais peut proposer des accès supplémentaires à des filtres avancés et à des informations de détail.

Ce module est utile pour le gérant souhaitant auditer l'activité de la journée, vérifier des transactions spécifiques, ou préparer le relevé journalier.

---

## Contenu

```
transactions/
├── transactions.php        Interface HTML : liste et filtres
├── transactions_logic.js   Chargement, filtrage et affichage
└── transactions_style.css  Mise en forme du tableau
```

---

## Fonctionnalités

### Affichage complet
- Liste de toutes les transactions du jour : en attente (buffer JSON) et validées (BDD)
- Détail complet de chaque transaction : panier, mode de paiement, caisse/borne, heure

### Filtres avancés
- Par plage horaire, montant min/max, type de paiement, numéro de caisse, numéro de borne

### Distinction pending / validated
- Les transactions du buffer JSON sont affichées avec un statut `en attente`
- Les transactions validées (déjà en BDD) sont marquées comme `validées`

---

## Interactions API

| Endpoint | Description |
|---|---|
| `api/get_transactions.php` | Récupère les transactions avec filtres optionnels |

---

## Lien avec le module Relevés

Ce module de consultation est distinct du module `releves/` qui permet d'effectuer la **validation officielle** (transfert du buffer JSON vers la BDD). La lecture des transactions ici ne modifie aucune donnée.
