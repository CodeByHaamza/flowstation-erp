# Interface Employé — FlowStation

## Description

Ce dossier contient l'ensemble des modules de l'interface employé de la station-service **FlowStation**. Ces modules sont chargés **après authentification** et s'affichent dans le dashboard principal sous forme de panneaux **iFrame** disposés en mosaïque. Chaque module est une application web indépendante qui communique avec les autres via l'API `postMessage` du navigateur.

L'employé dispose d'une vue complète de l'activité en cours : panier de caisse, état des pompes/bornes, suivi des transactions du jour et gestion des cartes client entreprise (CCE).

---

## Modules disponibles

| Module | Dossier | Description | Utilisé par |
|---|---|---|---|
| **Scan** | `scan/` | Scanner des produits et du carburant dans un panier, choisir le mode de paiement | Employé (caisse) |
| **Caisse** | `caisse/` | Encaissement en espèces avec rendu monnaie, billets et pièces | Employé (caisse) |
| **Pompes** | `pompes/` | Visualisation de l'état des 14 bornes (carburant + électrique) et envoi en caisse | Employé, Gérant |
| **Transactions** | `transactions/` | Affichage en temps réel des transactions du jour avec filtres | Employé, Gérant |
| **Gestion CCE** | `gestion_cce/` | Création, réédition et consultation des cartes client entreprise | Employé |

---

## Détail des modules

### `scan/` — Module Scan
- **Description** : Point d'entrée principal de la caisse. Permet de scanner des produits boutique via code-barres ou saisie manuelle, et d'ajouter du carburant/énergie manuellement. Le panier est géré en `localStorage`.
- **Utilisé par** : Employé en caisse
- **Fichiers** :
  - `scan.php` — Structure HTML du panier et des modales de paiement
  - `scan_logic.js` — Logique du panier, paiements (CB, CCE, espèces), algorithme glouton pour le rendu monnaie
  - `scan_style.css` — Mise en forme du module scan

---

### `caisse/` — Module Caisse
- **Description** : Interface d'encaissement espèces avec clavier de pièces et billets. Reçoit le panier depuis `localStorage` et calcule le rendu monnaie en temps réel. Génère une transaction et libère la pompe associée.
- **Utilisé par** : Employé (appelé depuis le module scan)
- **Fichiers** :
  - `caisse.php` — Interface clavier pièces/billets, récapitulatif, impression ticket
  - `caisse_logic.js` — Gestion des versements, calcul rendu, création transaction, libération pompe
  - `caisse_style.css` — Mise en forme du module caisse

---

### `pompes/` — Module Pompes
- **Description** : Tableau de bord des 14 bornes (4 carburant, 10 électriques). Affiche l'état en temps réel (libre, en cours, en attente de paiement, hors service). Permet d'envoyer une transaction borne vers la caisse (iframe scan).
- **Utilisé par** : Employé, Gérant
- **Fichiers** :
  - `pompes.php` — Structure HTML du dashboard bornes avec jauges et liste
  - `pompes_logic.js` — Simulation client, gestion état bornes, communication inter-iFrame
  - `pompes_style.css` — Mise en forme des cartes de bornes et jauges de stock

---

### `transactions/` — Module Transactions
- **Description** : Liste des transactions enregistrées pour la journée en cours. Se recharge automatiquement sur signal `RELOAD_TRANSACTIONS`. Permet le filtrage par heure, montant, type de paiement, numéro de caisse ou de borne.
- **Utilisé par** : Employé, Gérant
- **Fichiers** :
  - `transactions.php` — Structure HTML de la liste et de la modale de filtres
  - `transactions_logic.js` — Chargement et affichage des transactions, application des filtres
  - `transactions_style.css` — Mise en forme des lignes de transactions

---

### `gestion_cce/` — Module Gestion CCE
- **Description** : Gestion des Cartes Client Entreprise. Trois onglets : création d'une nouvelle carte, réédition d'une carte perdue, consultation du solde et de l'historique d'une carte existante.
- **Utilisé par** : Employé
- **Fichiers** :
  - `gestion_cce.php` — Structure HTML à 3 onglets + modale générique
  - `gestion_cce_logic.js` — Validation des formulaires, appels API, écoute du signal TPE
  - `gestion_cce_style.css` — Mise en forme des onglets et des formulaires

---

## Flux typique d'une journée employé

```
1. ARRIVÉE
   └─ L'employé s'authentifie → le dashboard charge les 5 iFrames en mosaïque

2. VENTE EN BOUTIQUE
   └─ Module Scan → scan code-barres produit (signal HW_SCAN reçu depuis le dashboard)
   └─ Produit ajouté au panier en localStorage
   └─ Répétition pour chaque article

3. VENTE CARBURANT (borne manuelle / caisse)
   └─ Module Pompes → simulation client → borne passe en "En attente"
   └─ Employé clique "Envoyer en caisse" → signal ADD_MANUAL_PUMP vers iframe-scan
   └─ Module Scan reçoit le plein, l'affiche dans le panier comme article énergie

4. PAIEMENT
   ├─ CB / CCE : signal START_PAYMENT vers dashboard → TPE → signal PAYMENT_SUCCESS vers scan
   ├─ Espèces : modale calculette interne au scan → algorithme glouton pour le rendu
   └─ Transaction créée via api/create_transaction.php
   └─ Signal RELOAD_TRANSACTIONS envoyé → module transactions se recharge

5. LIBÉRATION DE LA BORNE
   └─ Signal FREE_PUMP envoyé vers iframe-pompes → borne repassée à l'état "Libre"

6. CRÉATION / RÉÉDITION CCE
   └─ Module Gestion CCE → formulaire client → signal START_PAYMENT (10€) vers dashboard
   └─ TPE valide → signal CCE_PAYMENT_SUCCESS reçu → scan de la nouvelle carte
   └─ Appel api/cce.php pour enregistrement en BDD

7. FIN DE JOURNÉE
   └─ Le gérant consulte les transactions et génère le relevé journalier
```

---

## Communication inter-iFrames (postMessage)

Tous les modules s'exécutent dans des iFrames imbriquées dans le dashboard principal. Ils échangent des messages via `window.parent.postMessage(...)` et `window.addEventListener('message', ...)`.

| Signal | Émetteur | Destinataire | Description |
|---|---|---|---|
| `HW_SCAN` | Dashboard (scanner physique) | `iframe-scan` | Code-barres d'un produit scanné |
| `START_PAYMENT` | `scan`, `gestion_cce` | Dashboard (TPE) | Demande d'encaissement CB ou CCE |
| `PAYMENT_SUCCESS` | Dashboard (TPE) | `iframe-scan` | Paiement CB/CCE validé |
| `CCE_PAYMENT_SUCCESS` | Dashboard (TPE) | `iframe-gestion-cce` | Paiement CCE de 10€ pour carte validé |
| `CCE_PAYMENT_FAILED` | Dashboard (TPE) | `iframe-gestion-cce` | Paiement CCE refusé ou annulé |
| `PAYMENT_FAILED` | Dashboard (TPE) | `iframe-scan` | Paiement refusé |
| `ADD_MANUAL_PUMP` | `iframe-pompes` | `iframe-scan` | Envoi d'un plein (borne caisse) vers le panier |
| `FREE_PUMP` | `iframe-scan`, `iframe-caisse` | `iframe-pompes` | Libération d'une borne après paiement |
| `RELOAD_TRANSACTIONS` | `iframe-scan`, `iframe-caisse`, `iframe-pompes`, `iframe-gestion-cce` | `iframe-transactions` | Rechargement de la liste des transactions |

---

## Dépendances API

| API | Module(s) consommateur(s) | Description |
|---|---|---|
| `api/get_produits.php` | `scan` | Récupère la liste des produits boutique avec code, libellé, prix |
| `api/get_carburants.php` | `scan`, `pompes` | Récupère les types d'énergie (carburant + électrique) avec prix et stock |
| `api/get_pompes.php` | `pompes` | Récupère les niveaux de stock des cuves pour l'affichage des jauges |
| `api/update_stock.php` | `pompes` | Décrémente le stock d'un carburant après un plein simulé |
| `api/create_transaction.php` | `scan`, `caisse`, `pompes`, `gestion_cce` | Crée une nouvelle transaction (JSON + BDD selon validation gérant) |
| `api/get_transactions.php` | `transactions` | Récupère les transactions du jour avec filtres optionnels |
| `api/cce.php` | `gestion_cce` | Création, réédition, recherche et consultation des cartes CCE |
