# Module Scan — Caisse principale

## Description

Le module `scan/` est le **point d'entrée principal de la caisse employé**. Il simule un terminal point-of-sale (POS) complet : constitution d'un panier, scan de produits, ajout d'énergie, et déclenchement du paiement via tous les modes disponibles.

C'est le module le plus sollicité de l'espace employé. Il orchestre les appels vers le TPE virtuel et génère les transactions via l'API.

---

## Contenu

```
scan/
├── scan.php            Structure HTML du module (panier, boutons, modales)
├── scan_logic.js       Logique complète : panier, paiements, API
└── scan_style.css      Mise en forme du POS
```

---

## Fonctionnalités

### Scan de produits
- Simulation d'un **scan de code-barres** via le signal `HW_SCAN` envoyé par le dashboard
- Saisie manuelle via une modale avec champ de recherche par code ou libellé
- Chaque produit scanné est ajouté au panier avec sa quantité et son prix unitaire

### Gestion du panier
- Ajout, suppression et modification de quantité pour chaque article
- Calcul du total en temps réel
- Persistance du panier dans le `localStorage` (résiste aux rechargements d'iFrame)
- Support des articles carburant et électrique (reçus depuis `iframe-pompes`)

### Modes de paiement
- **CB** : envoie un signal `START_PAYMENT` au dashboard qui ouvre le TPE virtuel
- **CCE** : même signal avec le type CCE ; attend `PAYMENT_SUCCESS` pour valider
- **Espèces** : modale interne avec calculette de rendu monnaie (algorithme glouton)
- **Mixte CCE + CB** : paiement partiel CCE, solde par CB

### Création de transaction
À la validation du paiement, appelle `api/create_transaction.php` avec l'intégralité du panier et les informations de paiement. Envoie ensuite `RELOAD_TRANSACTIONS` pour rafraîchir le module transactions.

---

## Signaux postMessage

| Signal | Sens | Description |
|---|---|---|
| `HW_SCAN` | Reçu (dashboard → scan) | Code-barres d'un article scanné par le lecteur |
| `ADD_MANUAL_PUMP` | Reçu (pompes → scan) | Ajout d'un article énergie depuis une borne |
| `START_PAYMENT` | Émis (scan → dashboard) | Déclenche le TPE pour CB ou CCE |
| `PAYMENT_SUCCESS` | Reçu (dashboard → scan) | Confirme le paiement, finalise la transaction |
| `PAYMENT_FAILED` | Reçu (dashboard → scan) | Annule le paiement, réinitialise |
| `FREE_PUMP` | Émis (scan → pompes) | Libère la borne après paiement carburant |
| `RELOAD_TRANSACTIONS` | Émis (scan → dashboard) | Demande un rafraîchissement des transactions |

---

## Interactions API

| Endpoint | Description |
|---|---|
| `api/get_produits.php` | Charge le catalogue complet pour la recherche |
| `api/get_carburants.php` | Charge les types d'énergie disponibles |
| `api/create_transaction.php` | Enregistre la transaction finalisée |
| `api/banque.php` | Simulation CB (via TPE dashboard) |
| `api/cce.php` | Paiement CCE (via TPE dashboard) |
