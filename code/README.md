# FlowStation — Station-service ERP

## Description générale

**FlowStation** est un système de gestion intégré (ERP) pour station-service, développé dans le cadre d'une SAE de Management & Programmation (BUT Info S2). Il couvre l'ensemble du cycle opérationnel d'une station : de l'encaissement client en caisse ou à la borne automatique 24h/24, jusqu'à la supervision complète par le gérant (stocks, tarifs, réapprovisionnements, incidents, relevés journaliers).

Le système est articulé autour de trois espaces distincts correspondant à trois profils utilisateurs :

- **L'espace Client** — accessible sans authentification : caisse / TPE comptoir et automate 24h/24 (pompes carburant + bornes de recharge électrique).
- **L'espace Employé** — accessible après connexion : tableau de bord interne permettant de consulter les transactions du jour, les stocks et d'encaisser manuellement.
- **L'espace Gérant** — accessible via le même formulaire de connexion avec le flag `is_gerant = 1` : pilotage complet de la station (tarifs, réapprovisionnements, incidents, relevés, messagerie direction).

---

## Architecture

L'interface est organisée en **mosaïque d'iFrames** : chaque module fonctionnel (caisse, transactions, stocks, etc.) est une page PHP autonome chargée dans une iFrame du tableau de bord central. Cette approche permet une navigation sans rechargement de page et une séparation claire des responsabilités entre modules.

La couche de données est exposée via une **API PHP REST** (dossier `api/`) qui répond en JSON. Le front-end (Vanilla JS) consomme ces endpoints via `fetch()`.

---

## Structure des dossiers

```
code/
├── index.php               Point d'entrée public — menu de navigation vers les espaces
├── login.php               Formulaire de connexion employé / gérant
├── logout.php              Destruction de session et redirection vers l'accueil
├── db.php                  Connexion PDO à la base MariaDB (configuration centralisée)
├── style.css               Feuille de style de l'accueil public
├── login_style.css         Feuille de style du formulaire de connexion
│
├── api/                    Couche API REST PHP — réponses en JSON
│   ├── auth.php            Authentification utilisateur, création de session
│   ├── banque.php          Simulation de paiement CB (vérification code + solde)
│   ├── cce.php             Gestion des Cartes Client Embarquées (CCE) — crédit/débit/bonus
│   ├── check_alertes_stock.php  Vérification des stocks critiques + réappro automatique
│   ├── create_transaction.php   Enregistrement d'une transaction dans le buffer JSON
│   ├── gerant_incidents.php     Gestion des fiches incidents (CSV + BDD)
│   ├── gerant_releves.php       Relevés journaliers fusionnant buffer JSON et BDD
│   ├── gerant_reappro.php       CRUD des réapprovisionnements (produits + carburants)
│   ├── gerant_tarifs.php        Mise à jour des prix, produits et barème bonus CCE
│   ├── get_carburants.php       Liste des carburants et tarifs électriques disponibles
│   ├── get_pompes.php           Stocks actuels par type de carburant (affichage pompes)
│   ├── get_produits.php         Catalogue complet des produits boutique
│   ├── get_transactions.php     Transactions du jour (BDD + buffer JSON), filtrable
│   ├── mail_service.php         Messagerie simulée gérant → direction (JSON + uploads)
│   ├── update_stock.php         Décrémentation du stock carburant après distribution
│   └── valider_donnees.php      Validation et injection BDD des transactions en attente
│
├── views/                  Vues PHP par espace utilisateur
│   ├── client/             Interfaces publiques (caisse TPE, automate 24h/24)
│   │   └── automate/       Borne automatique carburant + recharge électrique
│   └── interne/            Interfaces authentifiées (employé + gérant)
│       └── dashboard/      Tableau de bord central en iFrames
│
└── data/                   Stockage fichier local (hors BDD)
    ├── transactions_attente.json   Buffer des transactions non encore validées en BDD
    ├── incidents_attente.csv       Fiches incidents créées par l'employé, avant validation
    ├── emails_history.json         Historique de la messagerie interne gérant
    └── uploads/                    Pièces jointes des courriels envoyés à la direction
```

---

## Stack technique

| Composant       | Technologie              |
|-----------------|--------------------------|
| Back-end        | PHP 8+                   |
| Base de données | MariaDB (via PDO)        |
| Front-end       | Vanilla JS + CSS         |
| Requêtes HTTP   | `fetch()` (API JSON)     |
| Stockage fichier | JSON, CSV (buffer local)|
| Authentification | Sessions PHP natif      |
| Icônes          | Font Awesome 6           |

---

## Rôles utilisateurs

### Client (non authentifié)
Accède à la **caisse TPE** (comptoir) ou à l'**automate 24h/24** directement depuis l'accueil. Il peut payer en CB (simulation bancaire), en espèces (rendu monnaie), ou avec sa **Carte Client Embarquée (CCE)**. La CCE permet d'accumuler des points bonus lors des rechargements.

### Employé (authentifié, `is_gerant = 0`)
Accède au **tableau de bord interne** après connexion. Il peut consulter les transactions du jour, vérifier les stocks, créer des fiches incidents, et visualiser les relevés. Il n'a pas accès aux modules réservés au gérant (tarifs, réapprovisionnements, messagerie direction).

### Gérant (authentifié, `is_gerant = 1`)
Dispose de tous les accès employé, plus les modules de pilotage :
- Modification des tarifs (carburants, électricité, produits boutique)
- Création et suivi des réapprovisionnements
- Validation des relevés journaliers (transfert du buffer JSON vers la BDD)
- Gestion des incidents (consultation + modification)
- Messagerie sécurisée vers la direction régionale

---

## Flux principal

```
Client arrive à la station
        │
        ├─► Caisse comptoir (views/client/tpe.php)
        │       │
        │       └─► Employé encaisse (CB / Espèces / CCE)
        │               │
        │               └─► Transaction créée dans le buffer JSON (create_transaction.php)
        │
        └─► Automate 24h/24 (views/client/automate/index.php)
                │
                ├─► Sélection carburant ou recharge électrique
                ├─► Pré-autorisation bancaire (banque.php) ou CCE (cce.php)
                ├─► Distribution + mise à jour stock (update_stock.php)
                └─► Transaction créée dans le buffer JSON (create_transaction.php)

                        │
                        ▼
              [Fin de journée — Gérant]
                        │
                ┌───────┴────────┐
                │ Relevé affiché │  ← gerant_releves.php (buffer JSON + BDD)
                │ Validation     │  ← valider_donnees.php (injection BDD, vidage buffer)
                └────────────────┘
```

---

## Prérequis

- **PHP 8.0 ou supérieur** avec l'extension `pdo_mysql` activée
- **MariaDB** (ou MySQL 8+) avec la base `flowstation` importée depuis `sql/BDD.sql`
- **Serveur web** : Apache (XAMPP, WAMP) ou Nginx avec PHP-FPM
- Accès en **écriture** sur le dossier `code/data/` (création automatique au premier appel)

---

## Lancer le projet

1. **Cloner ou copier** le dossier `code/` dans la racine web de votre serveur (ex : `htdocs/` pour XAMPP).
2. **Importer la base de données** :
   ```sql
   -- Depuis phpMyAdmin ou le terminal MySQL :
   SOURCE /chemin/vers/bdd.sql;
   ```
3. **Configurer la connexion BDD** dans `code/db.php` :
   ```php
   $host     = 'localhost';          // ou l'adresse de votre serveur
   $dbname   = 'flowstation';
   $username = 'votre_utilisateur';
   $password = 'votre_mot_de_passe';
   ```
4. **Vérifier les droits** du dossier `code/data/` (écriture nécessaire pour le serveur web).
5. **Ouvrir** `http://localhost/code/index.php` dans un navigateur.

### Comptes de test par défaut

| Identifiant | Mot de passe | Rôle    |
|-------------|--------------|---------|
| `1`         | `1`          | Gérant  |
| `2`         | `2`          | Employé |
| `3`         | `3`          | Employé |

> Le code CB de test pour la simulation bancaire est **`1234`**.
