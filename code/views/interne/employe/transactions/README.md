# Module Transactions — Historique du jour

## Description

Le module `transactions/` affiche la **liste complète des transactions enregistrées pour la journée en cours**. Il fusionne les données provenant de deux sources : le buffer JSON local (transactions en attente) et la base de données (transactions déjà validées).

Ce module est consulté en temps réel par les employés et le gérant pour suivre l'activité de la station tout au long de la journée.

---

## Contenu

```
transactions/
├── transactions.php        Structure HTML de la liste et des filtres
├── transactions_logic.js   Chargement, filtrage et affichage
└── transactions_style.css  Mise en forme du tableau de données
```

---

## Fonctionnalités

### Affichage en temps réel
- Liste chronologique de toutes les transactions du jour
- Données combinées : `data/transactions_attente.json` (statut `pending`) + BDD (statut `validated`)
- Statut visuel distinguant les transactions validées des transactions en attente

### Informations affichées par transaction
- Heure
- Montant total
- Mode de paiement (CB, CCE, Espèces, Mixte)
- Numéro de caisse ou de borne
- Détail du panier (produits, carburant, énergie)

### Filtres
La modale de filtres permet de restreindre l'affichage par :
- Plage horaire (de / à)
- Montant (min / max)
- Mode de paiement
- Numéro de caisse
- Numéro de borne

### Rechargement automatique
- Se recharge automatiquement à la réception du signal `RELOAD_TRANSACTIONS`
- Ce signal est émis par les modules scan, caisse et pompes à chaque nouvelle transaction

---

## Signaux postMessage

| Signal | Sens | Description |
|---|---|---|
| `RELOAD_TRANSACTIONS` | Reçu (dashboard → transactions) | Déclenche un rechargement de la liste |

---

## Interactions API

| Endpoint | Description |
|---|---|
| `api/get_transactions.php` | Récupère les transactions avec filtres optionnels en query string |

---

## Lien avec le module Relevés (gérant)

Les transactions affichées ici (en attente + validées) sont les mêmes que celles consultées par le gérant dans le module `releves/`. La différence est que le module relevés permet en plus de **valider** les transactions en attente (injection en BDD via `valider_donnees.php`).
