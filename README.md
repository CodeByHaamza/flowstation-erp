<div align="center">

<img src="assets/banner.svg" alt="FlowStation ERP — Gestion station-service multi-énergies (BUT 2)" width="100%">

<br><br>

<a href="https://github.com/CodeByHaamza/flowstation-erp/actions/workflows/ci.yml">
  <img src="https://img.shields.io/github/actions/workflow/status/CodeByHaamza/flowstation-erp/ci.yml?branch=main&style=for-the-badge&label=CI&labelColor=0f172a&color=22c55e" alt="CI">
</a>
<img src="https://img.shields.io/badge/PHP-8.3-777BB4?style=for-the-badge&labelColor=0f172a&logo=php&logoColor=white" alt="PHP 8.3">
<img src="https://img.shields.io/badge/MariaDB-11.4-4479A1?style=for-the-badge&labelColor=0f172a&logo=mariadb&logoColor=white" alt="MariaDB">
<img src="https://img.shields.io/badge/Docker-Compose-0ea5e9?style=for-the-badge&labelColor=0f172a&logo=docker&logoColor=white" alt="Docker">
<img src="https://img.shields.io/badge/Licence-MIT-a78bfa?style=for-the-badge&labelColor=0f172a" alt="MIT">

### Projet unifié **SAE Management & Réalisation (Projet 4E — Groupe 4B)** : conception agile, spécifications, suivi de sprints et ERP complet de station-service multi-énergies.

</div>

---

## Vue d'ensemble & Architecture

Ce dépôt regroupe en un seul espace propre les deux volets du projet de **BUT 2 Informatique (IUT Nice Côte d'Azur)** :
1. **Volet Management & Conception (`docs/management/`)** : critique de l'existant, cahier des besoins & User Stories (`V5_US_4B.pdf`), diagramme de Gantt, répartition des tâches et comptes rendus des 4 sprints de gestion.
2. **Volet Réalisation Logicielle (`code/` + `docs/programmation/`)** : ERP web complet (**FlowStation ERP**), base relationnelle MariaDB/MySQL, 8 sprints de développement, Docker Compose et pipeline CI/CD.

<div align="center">
  <img src="assets/architecture.svg" alt="Architecture FlowStation ERP" width="100%">
</div>

---

## Modules principaux

| Espace | Fonctionnalités |
|---|---|
| **Portail Client (`Automate 24/7` & `TPE`)** | Sélection pompe carburant (SP95-E10, SP98, Gazole, E85) ou borne électrique (Rapide / Lente), paiement CB simulé ou carte **CCE** avec code PIN |
| **Espace Employé (`views/interne/employe/`)** | Caisse boutique avec scan code-barres, gestion des pompes en direct, gestion et recharge des cartes CCE (+ paliers bonus), journal des transactions |
| **Espace Gérant (`views/interne/gerant/`)** | Pilotage des tarifs, réapprovisionnements automatiques sur seuil critique (≤ 20 %), relevés d'incidents, bilans qualité & messagerie interne |
| **API JSON (`code/api/`)** | Endpoints REST/JSON PDO sécurisés, alertes automatiques de cuves et clôture journalière |

---

## Démarrage rapide

### Avec Docker Compose (recommandé)

```bash
cp .env.example .env
docker compose up --build
```

Accédez à l'application sur **http://localhost:8081**. La base `sql/BDD.sql` est importée automatiquement au premier lancement.

### En local (PHP + MariaDB / MySQL)

```bash
mysql -u root -p -e "CREATE DATABASE flowstation CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
mysql -u root -p flowstation < sql/BDD.sql
php tests/smoke.php
php -S localhost:8081 -t code
```

---

## Comptes de démonstration

| ID | Mot de passe | Rôle |
|---|---|---|
| `1` | `admin` | Gérant |
| `2` | `employe1` | Employé |
| `3` | `employe2` | Employé |
| `4` | `employe3` | Employé |
| `5` | `employe4` | Employé |

*(Au premier login, les mots de passe sont automatiquement migrés vers un hachage `bcrypt` via `password_hash()`.)*  
**Code PIN TPE de test :** `1234` · **Cartes CCE démo :** ID `1` (PIN `1111`), ID `2` (PIN `0000`).

---

## Structure du dépôt

```text
flowstation-erp/
├── .github/workflows/ci.yml        # Lint PHP, import MariaDB, tests API & build Docker
├── assets/                         # Bannières et schémas SVG animés
├── code/                           # Application PHP 8.3 + JS/CSS + API JSON
├── docs/
│   ├── management/                 # Livrables gestion de projet, Gantt, User Stories, Sprints 1-4
│   └── programmation/              # Documentation technique, Realisation.html & Sprints 1-8
├── sql/BDD.sql                     # Schéma MariaDB/MySQL complet + déclencheur BonusCCE
├── tests/smoke.php                 # Vérification d'intégrité base de données
├── Dockerfile
├── docker-compose.yml
└── .env.example
```

---

## Équipe — Groupe 4B (BUT 2 Informatique)

- **Hamza Karrouchi** & **Mathis Supporta** — Product Owners & Développement
- **Damien Le Dain** & **Damien Nouvellon** — Scrum Masters & Développement
- **Stacy Dode** & **Nathan Lassaunière** — Documentation, Conception & Développement
