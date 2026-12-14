# Views / Client — Interfaces publiques

## Description

Le dossier `client/` regroupe toutes les interfaces accessibles **sans authentification**. Il s'agit des points de contact directs avec les clients de la station-service : la caisse comptoir (TPE) et la borne automatique 24h/24.

Ces interfaces simulent le matériel physique d'une vraie station (terminal de paiement INGENICO, borne carburant/électrique) et constituent la principale source de création de transactions dans l'application.

---

## Contenu

```
client/
├── tpe.php             Interface caisse comptoir (TPE)
├── tpe_logic.js        Logique JS du TPE (paiements, flux)
├── tpe_style.css       Mise en forme du TPE
└── automate/           Borne automatique 24h/24 (voir README dédié)
```

---

## Module TPE (`tpe.php`)

### But

Simule un **terminal de paiement électronique** de type comptoir, utilisé par un employé pour encaisser un client qui se présente en boutique ou à la caisse carburant.

### Fonctionnalités

- **Saisie manuelle du montant** — sans scan de produit, pour les opérations simples
- **Paiement CB** — simulation via `api/banque.php` avec saisie d'un code PIN à 4 chiffres
- **Paiement CCE** — débit de la Carte Client Embarquée après vérification du PIN
- **Paiement espèces** — rendu monnaie calculé automatiquement
- **Mode pré-autorisation** — pré-débite un montant avant la distribution carburant à l'automate

### Interactions API

| Endpoint | Utilisation |
|---|---|
| `api/banque.php` | Simulation autorisation CB |
| `api/cce.php` | Débit / vérification CCE |
| `api/create_transaction.php` | Création de la transaction dans le buffer |

### Impact

Chaque transaction validée via le TPE est enregistrée dans `data/transactions_attente.json`. Elle sera visible dans le tableau de bord des transactions et validée définitivement par le gérant lors du relevé journalier.

---

## Accès

Ces pages sont accessibles directement depuis le portail public (`index.php`) sans aucune connexion préalable.
