# Views / Client / Automate — Borne automatique 24h/24

## Description

Le dossier `automate/` implémente la **borne automatique libre-service** de la station-service. Accessible 24 heures sur 24 sans employé, elle permet aux clients de se servir en carburant ou de recharger un véhicule électrique de manière totalement autonome.

C'est l'interface la plus complexe de l'espace public : elle guide le client à travers plusieurs étapes séquentielles et interagit avec les systèmes de paiement et de stock en temps réel.

---

## Contenu

```
automate/
├── index.php           Écran d'accueil — sélection du type d'énergie
├── choix.php           Menu de sélection détaillée (pompe ou borne)
├── pompe.php           Interface de distribution carburant
├── borne.php           Interface de recharge électrique
├── paiement.php        Écran de paiement (CB / CCE / Espèces)
├── automate_logic.js   Logique de navigation entre étapes
├── borne_logic.js      Logique spécifique à la borne électrique
├── paiement_logic.js   Logique du module de paiement
└── automate_style.css  Mise en forme (aspect kiosque physique)
```

---

## Flux de navigation

```
index.php
    │
    ├──► Carburant ──► choix.php ──► pompe.php ──► paiement.php
    │                                   │
    │                          (sélection volume/plein)
    │
    └──► Électrique ──► choix.php ──► borne.php ──► paiement.php
                                        │
                               (sélection tarif/durée)
```

---

## Fonctionnalités

### Distribution carburant (`pompe.php`)
- Affichage des carburants disponibles avec leur stock actuel
- Sélection du volume souhaité (litres) ou plein complet
- Calcul automatique du prix en fonction du tarif en vigueur

### Recharge électrique (`borne.php`)
- Affichage des tarifs de recharge (rapide / lente)
- Sélection de la durée ou de la quantité d'énergie (kWh)

### Paiement (`paiement.php`)
- **CB** : simulation de pré-autorisation via `api/banque.php` avant distribution, puis débit final
- **CCE** : vérification du PIN et débit via `api/cce.php`
- **Espèces** : dépôt en enveloppe (rendu monnaie non géré à l'automate)

---

## Interactions API

| Endpoint | Étape | Description |
|---|---|---|
| `api/get_carburants.php` | Accueil / Choix | Récupère les carburants et tarifs électriques disponibles |
| `api/banque.php?action=pre_auth` | Paiement CB | Pré-autorisation avant distribution |
| `api/banque.php?action=paiement` | Paiement CB | Débit final après distribution |
| `api/cce.php?action=verify` | Paiement CCE | Vérification du code PIN |
| `api/cce.php?action=debit` | Paiement CCE | Débit du montant sur la carte |
| `api/update_stock.php` | Post-distribution | Décrémente le stock carburant distribué |
| `api/create_transaction.php` | Fin de transaction | Enregistre la transaction dans le buffer JSON |

---

## Impact sur le système

- Chaque utilisation de l'automate génère une transaction dans `data/transactions_attente.json`
- Le stock carburant est décrémenté en temps réel via `update_stock.php`
- Si le stock descend sous 20 % de la capacité, `check_alertes_stock.php` déclenche automatiquement un réapprovisionnement

---

## Design

Le style CSS (`automate_style.css`) reproduit l'aspect visuel d'un **kiosque physique** : écran de type borne, boutons larges tactiles, fond sombre, indicateurs lumineux de statut. L'objectif est d'imiter l'ergonomie d'un vrai automate de station-service.
