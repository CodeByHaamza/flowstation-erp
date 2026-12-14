# Module Caisse — Rendu monnaie espèces

## Description

Le module `caisse/` est un **calculateur de rendu monnaie** dédié aux paiements en espèces. Il reçoit le montant total à régler depuis le module scan et guide l'employé dans la saisie des billets et pièces remis par le client.

Ce module est appelé depuis `scan/` lorsque l'employé sélectionne le mode de paiement **Espèces**.

---

## Contenu

```
caisse/
├── caisse.php          Interface HTML du clavier espèces
├── caisse_logic.js     Logique de calcul du rendu monnaie
└── caisse_style.css    Mise en forme du module caisse
```

---

## Fonctionnalités

### Saisie des espèces
- Clavier virtuel représentant toutes les **coupures en euros** (billets : 500, 200, 100, 50, 20, 10, 5 € ; pièces : 2, 1, 0.50, 0.20, 0.10, 0.05, 0.02, 0.01 €)
- L'employé clique sur chaque coupure reçue ; le montant s'accumule en temps réel
- Affichage du **montant reçu** et du **rendu à rendre**

### Algorithme de rendu monnaie
- Calcul **glouton** : optimise le rendu en utilisant le minimum de coupures possible
- Décompose le rendu en billets et pièces selon les coupures disponibles
- Affichage clair du détail du rendu (ex: 1x10€, 2x2€, 1x0.50€)

### Finalisation de la transaction
- Une fois le montant reçu suffisant, validation de la transaction via `api/create_transaction.php`
- Envoi du signal `FREE_PUMP` si la transaction incluait un plein carburant
- Envoi du signal `RELOAD_TRANSACTIONS` pour rafraîchir l'historique

---

## Communication

| Signal | Sens | Description |
|---|---|---|
| `FREE_PUMP` | Émis (caisse → dashboard → pompes) | Libère la borne après paiement espèces |
| `RELOAD_TRANSACTIONS` | Émis (caisse → dashboard) | Rafraîchit le module transactions |

---

## Interactions API

| Endpoint | Description |
|---|---|
| `api/create_transaction.php` | Enregistre la transaction espèces finalisée |
