<div align="center">

<img src="assets/banner.svg" alt="FlowStation ERP — Gestion station-service multi-énergies (BUT 2)" width="100%">

<br><br>

<a href="https://univ-cotedazur.fr" target="_blank">
  <img src="assets/logo-UCA.webp" alt="Université Côte d'Azur" height="48">
</a>
&nbsp;&nbsp;&nbsp;&nbsp;
<a href="https://iut.univ-cotedazur.fr" target="_blank">
  <img src="assets/IUT.webp" alt="IUT Nice Côte d'Azur" height="48">
</a>

<br>

<sub><i>Projet d'année de <b>BUT 2 Informatique</b> (Management &amp; Réalisation 4E — Groupe 4B) — IUT Nice Côte d'Azur · Université Côte d'Azur</i></sub>

<br><br>

<a href="https://github.com/CodeByHaamza/flowstation-erp/actions/workflows/ci.yml">
  <img src="https://img.shields.io/github/actions/workflow/status/CodeByHaamza/flowstation-erp/ci.yml?branch=main&style=for-the-badge&label=CI%20%2B%20RBAC&labelColor=0f172a&color=22c55e" alt="CI">
</a>
<img src="https://img.shields.io/badge/PHP-8.3-777BB4?style=for-the-badge&labelColor=0f172a&logo=php&logoColor=white" alt="PHP 8.3">
<img src="https://img.shields.io/badge/MariaDB-11.4-4479A1?style=for-the-badge&labelColor=0f172a&logo=mariadb&logoColor=white" alt="MariaDB">
<img src="https://img.shields.io/badge/RBAC-Server%20Side-f59e0b?style=for-the-badge&labelColor=0f172a" alt="RBAC">
<img src="https://img.shields.io/badge/Docker-Compose-0ea5e9?style=for-the-badge&labelColor=0f172a&logo=docker&logoColor=white" alt="Docker">
<img src="https://img.shields.io/badge/Licence-MIT-a78bfa?style=for-the-badge&labelColor=0f172a" alt="MIT">

<br><br>

<table>
  <tr>
    <td align="center"><b>17</b><br><sub>endpoints API JSON</sub></td>
    <td align="center"><b>12</b><br><sub>sprints (Mgmt + Dev)</sub></td>
    <td align="center"><b>RBAC + Bcrypt</b><br><sub>API gérant protégée</sub></td>
    <td align="center"><b>3</b><br><sub>espaces (Client/Emp/Gérant)</sub></td>
    <td align="center"><b>Docker</b><br><sub>1 commande</sub></td>
  </tr>
</table>

</div>

---

## Aperçus animés & Architecture

<div align="center">
  <img src="assets/dashboard-preview.svg" alt="Monitoring cuves, réapprovisionnement auto et feuille de route 8 sprints" width="100%">
  <br><br>
  <img src="assets/architecture.svg" alt="Architecture FlowStation ERP" width="100%">
</div>

---

## Vue d'ensemble (Projet unifié Management + Dev)

Ce dépôt rassemble en un espace unique les deux dépôts originaux de mon **projet d'année de BUT 2 Informatique (Groupe 4B)** :
1. **Volet Management & Conception (`docs/management/`)** : critique de l'existant, cahier des besoins & User Stories (`V5_US_4B.pdf`), diagramme de Gantt, répartition des tâches et comptes rendus des **4 sprints** de gestion.
2. **Volet Réalisation Logicielle (`code/` + `docs/programmation/`)** : ERP web complet (**FlowStation ERP**), base MariaDB/MySQL, **8 sprints** de développement, [Realisation.html](docs/programmation/Realisation.html), Docker Compose et CI/CD.

---

## Modules & Sécurité

| Espace | Fonctionnalités |
|---|---|
| **Portail Client (`Automate 24/7` & `TPE`)** | Sélection pompe carburant (SP95-E10, SP98, Gazole, E85) ou borne EV (Rapide/Lente), paiement CB simulé ou carte **CCE** avec code PIN |
| **Espace Employé (`views/interne/employe/`)** | Caisse boutique avec scan code-barres, gestion des pompes, cartes CCE (+ paliers bonus), journal des transactions |
| **Espace Gérant (`views/interne/gerant/`)** | Tarifs, réapprovisionnements automatiques sur seuil critique (≤ 20 %), fiches incidents, bilans qualité & courriel interne |
| **Sécurité API (`code/api/_auth_guard.php`)** | Garde serveur `require_gerant()` (403 si non autorisé), requêtes préparées PDO, migration transparente vers `bcrypt` à la connexion, upload filtré par liste blanche |

---

## Démarrage rapide

### Avec Docker Compose (recommandé)

```bash
cp .env.example .env
docker compose up --build
```

Accédez à **http://localhost:8081** (healthcheck sur `/health.php`).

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

**Code PIN TPE de test :** `1234` · **Cartes CCE démo :** ID `1` (PIN `1111`), ID `2` (PIN `0000`).

---

## Contexte académique & Équipe (Groupe 4B — BUT 2)

- **Hamza Karrouchi** & **Mathis Supporta** — Product Owners & Développement
- **Damien Le Dain** & **Damien Nouvellon** — Scrum Masters & Développement
- **Stacy Dode** & **Nathan Lassaunière** — Documentation, Conception & Développement
