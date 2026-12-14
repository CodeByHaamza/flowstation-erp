# Views / Interne — Interfaces authentifiées

## Description

Le dossier `interne/` regroupe toutes les interfaces réservées au **personnel de la station** (employés et gérant). L'accès est conditionné à une authentification valide via `login.php` et la présence d'une session PHP active.

Ce dossier contient deux niveaux d'accès distincts :
- **`employe/`** — modules accessibles à tous les personnels authentifiés
- **`gerant/`** — modules réservés aux comptes avec le flag `is_gerant = 1`

Les deux espaces sont chargés dans le même tableau de bord (`dashboard/`) et accessibles via un **commutateur de rôle** dans l'interface.

---

## Structure

```
interne/
├── dashboard/          Tableau de bord central — conteneur des iFrames
├── employe/            Modules employé (scan, caisse, pompes, transactions, CCE)
└── gerant/             Modules gérant (tarifs, réappro, incidents, etc.)
```

---

## Sécurité d'accès

Chaque page PHP dans `interne/` commence par une vérification de session :

```php
session_start();
if (!isset($_SESSION['user_id'])) {
    header('Location: /code/login.php');
    exit;
}
```

Les modules gérant vérifient en plus :
```php
if (!$_SESSION['is_gerant']) {
    http_response_code(403);
    exit;
}
```

---

## Architecture : tableau de bord en mosaïque

Le point d'entrée de l'espace interne est `dashboard/dashboard.php`. Ce fichier :

1. Vérifie la session
2. Récupère le rôle de l'utilisateur (`is_gerant`)
3. Affiche une grille de **widgets redimensionnables et déplaçables**
4. Chaque widget charge un module dans une `<iframe>` indépendante

### Modules chargés selon le rôle

| Widget | Employé | Gérant |
|---|:---:|:---:|
| Scan / Caisse | Oui | Oui |
| Pompes | Oui | Oui |
| Transactions | Oui | Oui |
| Gestion CCE | Oui | Oui |
| Tarifs | Non | Oui |
| Réapprovisionnement | Non | Oui |
| Incidents | Non | Oui |
| Relevés | Non | Oui |
| CCE Paramètres | Non | Oui |
| Documents | Non | Oui |
| Bilan Qualité | Non | Oui |

---

## Communication inter-iFrames

Les modules s'échangent des signaux via `window.postMessage()`. Le dashboard est le **bus central** :

```
iframe-scan  ──postMessage(START_PAYMENT)──►  dashboard
dashboard    ──postMessage(PAYMENT_SUCCESS)──►  iframe-scan

iframe-pompes ──postMessage(ADD_MANUAL_PUMP)──►  iframe-scan
iframe-scan   ──postMessage(FREE_PUMP)──────────►  iframe-pompes

iframe-scan  ──postMessage(RELOAD_TRANSACTIONS)──►  iframe-transactions
```
