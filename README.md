<div align="center">

<img src="assets/banner.svg" alt="FlowStation ERP — Supervision station-service multi-énergies (BUT 2)" width="100%">

<br><br>

<a href="https://iut.univ-cotedazur.fr/" target="_blank">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/logo-iut-dark.png">
    <source media="(prefers-color-scheme: light)" srcset="assets/logo-iut-light.png">
    <img src="assets/logo-iut-light.png" alt="IUT Nice Côte d'Azur" height="58">
  </picture>
</a>
&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
<a href="https://univ-cotedazur.fr/" target="_blank">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/logo-uca-dark.png">
    <source media="(prefers-color-scheme: light)" srcset="assets/logo-uca-light.png">
    <img src="assets/logo-uca-light.png" alt="Université Côte d'Azur" height="44">
  </picture>
</a>

<br>

<sub><i>Projet d'année unifié de <b>BUT 2 Informatique</b> (Management &amp; Réalisation Station 4E — Groupe 4B) · IUT Nice Côte d'Azur</i></sub>

<br><br>

<a href="https://github.com/CodeByHaamza/flowstation-erp/actions/workflows/ci.yml">
  <img src="https://img.shields.io/github/actions/workflow/status/CodeByHaamza/flowstation-erp/ci.yml?branch=main&style=for-the-badge&label=CI%20%2B%20RBAC&labelColor=111827&color=f59e0b" alt="CI">
</a>
<img src="https://img.shields.io/badge/PHP-8.3-f59e0b?style=for-the-badge&labelColor=111827&logo=php&logoColor=white" alt="PHP 8.3">
<img src="https://img.shields.io/badge/MariaDB-11.4-0ea5e9?style=for-the-badge&labelColor=111827&logo=mariadb&logoColor=white" alt="MariaDB">
<img src="https://img.shields.io/badge/RBAC-Gérant%20Guard-ef4444?style=for-the-badge&labelColor=111827" alt="RBAC">
<img src="https://img.shields.io/badge/Agile-4%20%2B%208%20Sprints-10b981?style=for-the-badge&labelColor=111827" alt="Agile">
<img src="https://img.shields.io/badge/Docker-Compose-38bdf8?style=for-the-badge&labelColor=111827&logo=docker&logoColor=white" alt="Docker">

</div>

---

## Poste de Pilotage — Monitoring Cuves & Architecture

<div align="center">
  <img src="assets/dashboard-preview.svg" alt="Tableau de bord FlowStation ERP — Cuves, bornes EV et feuille de route Agile" width="100%">
  <br><br>
  <img src="assets/architecture.svg" alt="Architecture FlowStation ERP — 3 pôles métiers" width="100%">
</div>

---

## Un Projet, Deux Dépôts Fusionnés *(Management 4 Sprints → Dev 8 Sprints)*

Plutôt que de laisser la gestion de projet et le code dispersés, ce dépôt réunit de bout en bout notre **projet annuel de BUT 2 Informatique (Groupe 4B)** pour la modernisation d'une station-service multi-énergies (**4E**) :

<table>
  <thead>
    <tr>
      <th width="50%">Phase I — Pilotage Agile (<code>docs/management/</code>)</th>
      <th width="50%">Phase II — Réalisation ERP (<code>code/</code> &amp; <code>docs/programmation/</code>)</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>
        <ul>
          <li>Audit critique de l'infrastructure existante</li>
          <li>Recueil des besoins &amp; User Stories (<code>V5_US_4B.pdf</code>)</li>
          <li>Planification Gantt, matrices de risques &amp; charge</li>
          <li><b>4 Sprints</b> complets de conception fonctionnelle</li>
        </ul>
      </td>
      <td>
        <ul>
          <li>ERP web multi-pôles : <b>17 endpoints API JSON</b></li>
          <li><b>8 Sprints</b> d'itération continue — <a href="docs/programmation/Realisation.html">Journal Realisation.html</a></li>
          <li>Base relationnelle <code>sql/BDD.sql</code> normalisée MariaDB</li>
          <li>Conteneurisation Docker Compose &amp; tests smoke CI</li>
        </ul>
      </td>
    </tr>
  </tbody>
</table>

---

## Chaîne Opérationnelle & Contrôle d'Accès (`RBAC`)

| Pôle Opérationnel | Routes & Vues | Opérations Métiers | Contrôle Serveur |
|---|---|---|---|
| **Automate 24/7 & TPE** | `Automate 24/7` | Distribution carburant (`SP95-E10`, `SP98`, `Gazole`, `E85`), recharge EV, paiement CB / carte **CCE + PIN** | Validation montants & PIN côté serveur |
| **Caisse & Piste Employé** | `views/interne/employe/` | Encaissement scan code-barres boutique, gestion pompes, fidélité CCE, historique transactions | Authentification session (`bcrypt`) |
| **Supervision Gérant** | `views/interne/gerant/` | Ajustement tarifs, réapprovisionnements auto sur **seuil critique (≤ 20 %)**, incidents, qualité & courriel interne | Garde **`require_gerant()`** (`_auth_guard.php` → HTTP `403` garanti) |

---

## Déploiement Instantané & Jeux d'Essai

### Avec Docker Compose

```bash
cp .env.example .env
docker compose up --build
```

Interface accessible sur **http://localhost:8081** *(healthcheck `/health.php`)*.

### Sans Docker *(PHP 8.3 + MariaDB)*

```bash
mysql -u root -p -e "CREATE DATABASE flowstation CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
mysql -u root -p flowstation < sql/BDD.sql
php tests/smoke.php
php -S localhost:8081 -t code
```

<details>
<summary><b>Comptes opérateurs &amp; codes PIN TPE/CCE de démonstration</b></summary>
<br>

| ID Opérateur | Mot de passe | Accès |
|---|---|---|
| `1` | `admin` | **Gérant** *(accès complet API & supervision)* |
| `2` à `5` | `employe1` à `employe4` | **Employé** *(caisse, pompes, CCE — bloqué sur endpoints Gérant)* |

- **Code PIN TPE simulateur** : `1234`
- **Cartes CCE pré-enregistrées** : Carte `1` *(PIN `1111`)* · Carte `2` *(PIN `0000`)*

</details>

---

## Groupe 4B — Promotion BUT 2 Informatique *(IUT Nice Côte d'Azur)*

- **Hamza Karrouchi** &amp; **Mathis Supporta** — Product Owners &amp; Développement Full-Stack
- **Damien Le Dain** &amp; **Damien Nouvellon** — Scrum Masters &amp; Développement
- **Stacy Dode** &amp; **Nathan Lassaunière** — Conception, Documentation &amp; Développement
