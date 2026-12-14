# API FlowStation — Documentation des endpoints PHP

## Description

Le dossier `api/` constitue la **couche API REST** du projet FlowStation. Chaque fichier PHP est un endpoint indépendant qui :

- Reçoit des paramètres via `GET`, `POST` ou le corps de la requête (`php://input` en JSON)
- Exécute la logique métier (requêtes SQL, lecture/écriture de fichiers)
- Retourne systématiquement une réponse **JSON** avec un champ `status` (`success` ou `error`)

Ces endpoints sont appelés par le front-end JavaScript via `fetch()`, sans rechargement de page.

---

## Tableau des endpoints

| Fichier | Méthode(s) | Action(s) disponibles | Utilisé par | Description courte |
|---|---|---|---|---|
| `auth.php` | POST | _(aucun paramètre `action`)_ | `login.php` | Authentifie un utilisateur, crée la session PHP et redirige vers le dashboard |
| `banque.php` | POST | `paiement`, `pre_auth` | Caisse TPE, Automate 24/7 | Simule une validation bancaire CB : vérifie le code 4 chiffres et le solde fictif |
| `cce.php` | GET / POST | `create_cce`, `search_cce`, `reissue_cce`, `check`, `set_code`, `verify`, `credit`, `debit`, `get_cce_info` | Caisse TPE, Automate 24/7, Dashboard gérant | Gestion complète de la Carte Client Embarquée : création, recherche, rechargement (crédit), paiement (débit), réémission |
| `check_alertes_stock.php` | GET | _(aucun)_ | Dashboard gérant (appel automatique) | Vérifie si un stock carburant est critique (≤ 20 % de la capacité max) et crée automatiquement un réapprovisionnement si aucun n'est déjà planifié |
| `create_transaction.php` | POST (JSON body) | _(aucun)_ | Caisse TPE, Automate 24/7 | Enregistre une transaction dans le buffer `data/transactions_attente.json` avec un identifiant temporaire unique |
| `gerant_incidents.php` | GET / POST | `list`, `create`, `update` | Dashboard gérant | Gestion des fiches incidents : liste fusionnée BDD + CSV, création dans le CSV en attente, modification dans le CSV |
| `gerant_releves.php` | GET | _(aucun)_ | Dashboard gérant | Produit les relevés journaliers en fusionnant les transactions du buffer JSON (statut `pending`) et celles déjà validées en BDD (statut `validated`) |
| `gerant_reappro.php` | GET / POST | `get_all_reappros`, `get_reappro_details`, `get_all_products`, `change_state`, `update_reappro`, `create_reappro` | Dashboard gérant | CRUD complet des réapprovisionnements : liste, détail, création, modification, changement d'état ; applique automatiquement les stocks à chaque appel |
| `gerant_tarifs.php` | GET / POST | `get_all`, `update_price`, `update_min_cce`, `add_product`, `update_bonus` | Dashboard gérant | Lecture et mise à jour des tarifs (carburants, électricité, produits boutique), du minimum de rechargement CCE et du barème de bonus fidélité |
| `get_carburants.php` | GET | _(aucun)_ | Caisse TPE, Automate 24/7 | Retourne la liste fusionnée des carburants (avec stock) et des tarifs électriques (toujours disponibles) |
| `get_pompes.php` | GET | _(aucun)_ | Dashboard employé / gérant | Retourne le stock actuel et le stock maximum par type de carburant (utilisé pour l'affichage des jauges de pompes) |
| `get_produits.php` | GET | _(aucun)_ | Caisse TPE, Dashboard | Retourne le catalogue complet des produits boutique, trié par libellé |
| `get_transactions.php` | GET | _(aucun, filtres en query string)_ | Dashboard employé / gérant | Retourne toutes les transactions du jour depuis la BDD et le buffer JSON, avec filtres optionnels (heure, montant, type paiement, caisse, pompe) |
| `mail_service.php` | GET / POST | `send`, `history` | Dashboard gérant | Messagerie interne simulée : envoi de courriels vers la direction (avec pièces jointes), consultation de l'historique stocké en JSON |
| `update_stock.php` | POST (JSON body) | _(aucun)_ | Automate 24/7 | Décrémente le stock carburant dans la BDD après qu'un client a été servi |
| `valider_donnees.php` | POST (JSON body) | `releve_jour` | Dashboard gérant | Valide le relevé d'une date donnée : injecte les transactions du buffer JSON dans la BDD (tables `TransactionsJours`, `ContenuCarTran`, `ContenuElecTran`, `ContenuProTran`) et vide le buffer |

---

## Sécurité

- **PDO avec requêtes préparées** : toutes les requêtes SQL utilisent des paramètres nommés ou positionnels (`?`, `:param`). Il n'y a aucune interpolation directe de variables dans les requêtes SQL (sauf un cas résiduel dans `get_transactions.php` pour les sous-requêtes de détail).
- **Sessions PHP** : l'accès au dashboard et aux APIs sensibles repose sur les sessions natives PHP. La variable `$_SESSION['is_gerant']` conditionne l'affichage des modules gérant côté front.
- **Validation des entrées** : les actions inconnues retournent une erreur JSON, les montants sont castés en `float`, les identifiants en `int`.
- **Gestion des erreurs** : chaque endpoint est enveloppé dans un `try/catch (PDOException | Exception)` qui retourne un JSON d'erreur propre au lieu d'afficher une stack trace.

> **Note** : Le fichier `db.php` contient les identifiants de connexion en clair. Dans un environnement de production, ces informations doivent être externalisées dans des variables d'environnement ou un fichier de configuration hors de la racine web.

---

## Buffer de transactions — `data/transactions_attente.json`

Le fichier `data/transactions_attente.json` joue le rôle de **file d'attente persistante** entre la caisse/l'automate et la base de données.

**Pourquoi ce buffer ?**
Les transactions sont créées en temps réel (caisse, automate), mais leur injection définitive en base de données n'intervient qu'à la **validation manuelle du gérant** en fin de journée. Ce découplage permet :
- De ne pas bloquer une vente si la connexion BDD est momentanément indisponible.
- De regrouper les transactions en un lot validé d'un coup par le gérant.
- De permettre au gérant de consulter les ventes en cours avant de les officialiser.

**Cycle de vie d'une transaction :**
```
create_transaction.php  →  transactions_attente.json (status: pending)
                                        │
                        [Validation gérant via valider_donnees.php]
                                        │
                        TransactionsJours (BDD) + vidage du buffer
                        (status: validated)
```

---

## Réapprovisionnement automatique

Le fichier `check_alertes_stock.php` (et, en parallèle, l'en-tête de `gerant_reappro.php`) implémente un système de **réapprovisionnement automatique des carburants** :

1. À chaque appel, le système vérifie si le stock de chaque carburant est inférieur ou égal à **20 % de sa capacité maximale**.
2. Si c'est le cas, et qu'aucun réapprovisionnement `actif` ou `a_venir` n'existe déjà pour ce carburant, un nouveau réapprovisionnement est créé automatiquement en BDD avec une quantité suffisante pour revenir à 100 % et une date prévue à **J+7**.
3. Les réapprovisionnements dont la date est passée (après 6h00 le jour J) sont automatiquement clôturés (`etat = 'termine'`) et leurs quantités sont créditées dans les stocks.
4. Les commandes `a_venir` non lancées dont la date est dépassée passent en `inactif` et leur date est effacée.

**États possibles d'un réapprovisionnement :**

| État | Signification |
|---|---|
| `inactif` | Brouillon, pas encore planifié |
| `a_venir` | Planifié pour une date future |
| `actif` | En cours de livraison |
| `termine` | Livraison effectuée, stocks mis à jour |
