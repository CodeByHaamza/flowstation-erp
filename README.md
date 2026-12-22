<div align="center">

<img src="assets/banner.svg" alt="FlowStation : la pompe, la caisse et la gérance, dans la même station" width="100%">

<br>

<a href="https://iut.univ-cotedazur.fr/"><picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/logo-iut-dark.png">
  <img src="assets/logo-iut-light.png" alt="IUT Nice Côte d'Azur" height="56">
</picture></a>
&nbsp;&nbsp;&nbsp;&nbsp;
<a href="https://univ-cotedazur.fr/"><picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/logo-uca-dark.png">
  <img src="assets/logo-uca-light.png" alt="Université Côte d'Azur" height="42">
</picture></a>

<sub>Projet annuel du groupe 4B, <b>BUT 2 Informatique</b>, IUT Nice Côte d'Azur</sub>

<a href="https://github.com/CodeByHaamza/flowstation-erp/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/CodeByHaamza/flowstation-erp/ci.yml?branch=main&style=for-the-badge&label=CI&labelColor=101d33&color=2ecc71" alt="État de la CI"></a>
<img src="https://img.shields.io/badge/PHP_8.3-sans_framework-3498db?style=for-the-badge&labelColor=101d33&logo=php&logoColor=white" alt="PHP 8.3">
<img src="https://img.shields.io/badge/MariaDB_11.4-transactions-1abc9c?style=for-the-badge&labelColor=101d33&logo=mariadb&logoColor=white" alt="MariaDB 11.4">
<img src="https://img.shields.io/badge/JavaScript-sans_bibliothèque-f39c12?style=for-the-badge&labelColor=101d33&logo=javascript&logoColor=white" alt="JavaScript">
<img src="https://img.shields.io/badge/Docker-une_commande-2f6fb0?style=for-the-badge&labelColor=101d33&logo=docker&logoColor=white" alt="Docker">

**[Essayer](#essayer)** · **[La station](#la-station)** · **[Sous le capot](#sous-le-capot)** · **[Tests](#tests)** · **[Un an de projet](#un-an-de-projet)** · **[L'équipe](#léquipe)**

</div>

Le logiciel d'une station-service : le client se sert à l'automate, l'employé encaisse sur un seul écran, et le gérant suit
les cuves, les prix et les ventes de la journée.

<div align="center">
<img src="assets/captures/caisse.webp" alt="L'employé scanne deux articles, sert un plein à la pompe 3, l'envoie en caisse, encaisse par carte et imprime le ticket" width="860">
</div>

## Essayer

Il faut [Docker](https://docs.docker.com/get-docker/).

```bash
git clone https://github.com/CodeByHaamza/flowstation-erp.git && cd flowstation-erp
cp .env.example .env
docker compose up --build      # puis http://localhost:8081
```

| Compte | Mot de passe | Il peut |
|---|---|---|
| `1` | `admin` | tout : c'est le gérant |
| `2` à `5` | `employe1` à `employe4` | tenir la caisse, les pompes et les cartes clientes |

La banque est simulée : le code de la carte bancaire est `1234`. Deux cartes clientes existent déjà, la `1` (code `1111`) et la `2`
(code `0000`).

<details>
<summary>Sans Docker, avec PHP 8.3 et MariaDB</summary>

```bash
mysql -u root -p -e "CREATE DATABASE flowstation CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
mysql -u root -p flowstation < sql/BDD.sql
DB_HOST=127.0.0.1 DB_USER=root DB_PASS=... DATA_DIR=/tmp php -S localhost:8081 -t code
```

</details>

## La station

<table>
<tr>
<td width="50%"><img src="assets/captures/automate.webp" alt="L'automate pendant un plein de SP98"></td>
<td width="50%"><img src="assets/captures/poste.webp" alt="Le poste de l'employé, avec la caisse, les cartes, les pompes et les ventes du jour"></td>
</tr>
<tr>
<td><b>L'automate.</b> Le client choisit, paie, puis se sert. La pompe s'arrête au montant autorisé, et une borne recharge les voitures électriques.</td>
<td><b>Le poste de l'employé.</b> Quatre modules à déplacer et à redimensionner. Un plein passe de la pompe au panier en un clic.</td>
</tr>
<tr>
<td width="50%"><img src="assets/captures/gerance.webp" alt="La première page du gérant"></td>
<td width="50%"><img src="assets/captures/suivi.webp" alt="La deuxième page du gérant"></td>
</tr>
<tr>
<td><b>La gérance.</b> Les prix, les commandes et la fidélité. Une cuve à 20 % commande seule sa livraison.</td>
<td><b>Le suivi.</b> Incidents, bilans qualité, échanges avec la direction, et la journée à valider le soir.</td>
</tr>
</table>

On règle en carte bancaire, en espèces, avec la carte cliente de la station, ou les trois à la fois.

## Sous le capot

```mermaid
flowchart LR
    A["Automate"] & E["Poste employé<br/>quatre modules"] & G["Gérance<br/>huit modules"] --> P["code/api<br/>rôle, saisies"] --> S["src<br/>règles de la station"] --> B[("MariaDB")]
    E <-- messages --> T["Scanner et terminal<br/>simulés"]
```

- **Les prix viennent du serveur.** La caisse n'envoie que des articles et des quantités ; un total qui ne tombe pas juste est refusé.
- **Une vente, une transaction.** Les lignes, le stock et la carte cliente changent ensemble, même avec dix caisses à la fois.
- **Un accord ne sert qu'une fois.** Sans réponse du terminal, pas de vente par carte.
- **Un code ne se devine pas.** Cinq erreurs bloquent un compte ou une carte dix minutes.
- **Seul `code/` est servi.** Les règles, le SQL et la documentation restent hors de portée du navigateur.

Le détail est dans l'[architecture](docs/ARCHITECTURE.md), l'historique dans les [changements](CHANGELOG.md).

## Tests

```bash
python3 tests/test_http.py http://localhost:8081          # 34 parcours, sans rien installer
python3 tests/test_navigateur.py http://localhost:8081    # 9 parcours dans Chromium, avec Playwright
```

Les premiers vérifient les règles : droits, prix, paiements, livraisons, caisses simultanées. Les seconds se servent de la station
comme un employé, un gérant ou un client. La CI les relance à chaque push sur une installation neuve. Ils écrivent dans la base :
à lancer sur une station de test.

## Un an de projet

Quatre sprints de gestion de projet, puis huit de réalisation.

| Document | Contenu |
|---|---|
| [Critique de l'existant](docs/management/Critique_de_Lexistant_groupe_4B.pdf) | la station avant le projet |
| [User stories](docs/management/V5_US_4B.pdf), [Gantt](docs/management/Diagramme_de_Gantt_4B.xlsx) | les besoins et le calendrier |
| [Sprints de gestion](docs/management/sprints), [sprints de réalisation](docs/programmation/sprints) | les douze comptes rendus |
| [Documentation de réalisation](docs/programmation/FlowStation_ERP_Documentation_Realisation.pdf) | le document du rendu final, avant la version 2 |

## L'équipe

| | Rôle |
|---|---|
| **Hamza Karrouchi** · [@CodeByHaamza](https://github.com/CodeByHaamza) | Product Owner, développement |
| **Mathis Supporta** | Product Owner, développement |
| **Damien Nouvellon** · [@Corbover](https://github.com/Corbover) | Scrum Master, développement |
| **Damien Le Dain** | Scrum Master, développement |
| **Stacy Dode** | conception, documentation, développement |
| **Nathan Lassaunière** | conception, documentation, développement |

<sub>Code sous [licence MIT](LICENSE). Les logos appartiennent à leurs établissements.</sub>
