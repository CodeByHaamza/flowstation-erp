# Module Gestion CCE — Cartes Client Embarquées

## Description

Le module `gestion_cce/` permet la gestion complète des **Cartes Client Embarquées (CCE)** : le système de fidélité de la station FlowStation. Les employés peuvent créer de nouvelles cartes, rééditer une carte perdue ou consultée, et visualiser le solde et l'historique d'une carte existante.

---

## Contenu

```
gestion_cce/
├── gestion_cce.php         Interface HTML à 3 onglets
├── gestion_cce_logic.js    Logique des formulaires et appels API
└── gestion_cce_style.css   Mise en forme des onglets et cartes
```

---

## Fonctionnalités

### Onglet 1 — Création d'une carte
- Formulaire de saisie des informations client : nom, prénom, email, téléphone
- Création de la carte dans la BDD via `api/cce.php?action=create_cce`
- La carte est créée sans code PIN (le client le définit lui-même à sa première utilisation)
- Facturation de la création : déclenchement d'un paiement de 10 € via `START_PAYMENT`

### Onglet 2 — Réédition d'une carte perdue
- Recherche de la carte d'origine par nom/prénom/email/téléphone
- Création d'une nouvelle carte avec transfert du crédit depuis l'ancienne
- L'ancienne carte est désactivée dans la BDD

### Onglet 3 — Consultation d'une carte
- Recherche et affichage des informations complètes d'une carte existante
- Solde actuel, bonus cumulés, historique des rechargements et des dépenses
- Possibilité de recharger la carte manuellement (crédit + bonus selon les paliers)

---

## Système de bonus

Lors d'un rechargement, le montant est majoré d'un **bonus calculé selon les paliers définis par le gérant** (table `BonusCCE`). Exemple : recharger 50 € peut créditer 52 € si un palier de +4% existe pour cette tranche.

Le calcul est effectué dans `api/cce.php?action=credit`.

---

## Signaux postMessage

| Signal | Sens | Description |
|---|---|---|
| `START_PAYMENT` | Émis (gestion_cce → dashboard) | Déclenche le TPE pour facturation de création de carte (10€) |
| `CCE_PAYMENT_SUCCESS` | Reçu (dashboard → gestion_cce) | Paiement validé, finalise la création |
| `CCE_PAYMENT_FAILED` | Reçu (dashboard → gestion_cce) | Paiement refusé, annule la création |
| `RELOAD_TRANSACTIONS` | Émis (gestion_cce → dashboard) | Rafraîchit l'historique après rechargement |

---

## Interactions API

| Endpoint | Description |
|---|---|
| `api/cce.php?action=create_cce` | Crée une nouvelle carte |
| `api/cce.php?action=search_cce` | Recherche par critères client |
| `api/cce.php?action=reissue_cce` | Réédition avec transfert de crédit |
| `api/cce.php?action=get_cce_info` | Infos complètes + historique |
| `api/cce.php?action=credit` | Rechargement avec calcul de bonus |
| `api/create_transaction.php` | Enregistre la transaction de rechargement |
