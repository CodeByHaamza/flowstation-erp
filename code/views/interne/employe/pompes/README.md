# Module Pompes — Monitoring des bornes

## Description

Le module `pompes/` est le **tableau de bord de surveillance des pompes et bornes** de la station. Il affiche en temps réel l'état de toutes les pompes carburant et bornes de recharge électrique, ainsi que les niveaux de stock des cuves.

Ce module est visible par les employés et le gérant. Il permet de détecter en un coup d'œil les bornes occupées, en attente de paiement ou hors service, et d'envoyer une transaction carburant vers la caisse.

---

## Contenu

```
pompes/
├── pompes.php          Structure HTML du dashboard des bornes
├── pompes_logic.js     Logique de simulation et de communication
└── pompes_style.css    Mise en forme des cartes de bornes et jauges
```

---

## Fonctionnalités

### Affichage des bornes
- Grille visuelle représentant toutes les **pompes carburant** (4) et **bornes électriques** (10)
- Indicateur d'état par borne : `libre` / `en cours` / `en attente de paiement` / `hors service`
- Couleurs distinctes par état pour une lecture rapide

### Jauges de stock carburant
- Affichage du **niveau de stock actuel** et de la **capacité maximale** pour chaque type de carburant
- Mise en évidence visuelle lorsque le stock est bas (inférieur à 20 %)
- Données récupérées via `api/get_pompes.php` et rafraîchies périodiquement

### Simulation client (mode démo)
- Un client simulé peut "arriver" à une borne via un bouton dédié
- La borne passe alors en état "en cours" puis "en attente de paiement"
- L'employé peut consulter les détails du plein effectué

### Envoi en caisse
- Bouton "Envoyer en caisse" sur chaque borne en attente de paiement
- Envoie le signal `ADD_MANUAL_PUMP` à `iframe-scan` avec les détails de la transaction (type carburant, volume, prix)
- La borne reste en état "en attente" jusqu'à réception du signal `FREE_PUMP`

---

## Signaux postMessage

| Signal | Sens | Description |
|---|---|---|
| `ADD_MANUAL_PUMP` | Émis (pompes → scan) | Envoie un plein vers le panier de caisse |
| `FREE_PUMP` | Reçu (scan/caisse → pompes) | Libère la borne, repasse en état "libre" |
| `RELOAD_TRANSACTIONS` | Émis (pompes → dashboard) | Rafraîchit l'historique après transaction directe |

---

## Interactions API

| Endpoint | Description |
|---|---|
| `api/get_pompes.php` | Récupère les niveaux de stock carburant |
| `api/get_carburants.php` | Récupère les types de carburant disponibles |
| `api/update_stock.php` | Décrémente le stock après distribution |
| `api/create_transaction.php` | Crée une transaction directe depuis une borne |

---

## Impact sur le système

- Les niveaux de stock affichés ici servent de base à l'alerte automatique dans `check_alertes_stock.php`
- Une borne "hors service" n'apparaît pas dans les options de l'automate 24/7
