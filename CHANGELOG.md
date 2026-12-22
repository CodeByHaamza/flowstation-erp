# Changelog

## [2.0.0] - 2026-12-23
Le serveur est réécrit et les modules nettoyés. La base change : l'ancienne doit être recréée avec `docker compose down -v`.

### Corrigé
- **Accès** : vendre, modifier un stock ou une carte se faisait sans être connecté, et les pages du gérant s'ouvraient à tous.
- **Argent** : le prix et le total venaient du navigateur. Un débit négatif créditait la carte cliente, et n'importe qui pouvait changer son code.
- **Codes** : mots de passe et codes des cartes étaient lisibles dans la base, avec des essais illimités.
- **Automate** : `?paye=true` dans l'adresse débloquait une pompe. Aucune vente n'était enregistrée, et un paiement refusé par la banque passait avec le code 1234.
- **Terminal** : la carte restait insérée après un paiement, et annuler une étape bloquait un paiement mixte.
- **Caisse** : l'électricité ajoutée au panier disparaissait de la vente, et un plein en attente était perdu au rechargement.
- **Fenêtres** : le bouton « Valider l'encaissement » était hors d'atteinte dans une tuile de taille normale.
- **Borne électrique** : le bouton « Arrêter la charge » et le temps restant n'étaient branchés à rien.
- **Gérance** : archiver un incident répondait toujours « Type inconnu », une livraison pouvait arriver deux fois, et valider la journée pouvait perdre une vente faite au même moment.
- Un nom de produit ou de client était affiché comme du HTML.

### Ajouté
- L'état d'une pompe, le panier et les brouillons survivent à un rechargement et à une reconstruction du conteneur.
- 34 parcours HTTP et 9 parcours dans un vrai navigateur, relancés par la CI sur une installation neuve.
- `docs/ARCHITECTURE.md`, qui remplace les notes éparpillées dans `code/`.

### Modifié
- L'API passe de 17 fichiers à 11, tous construits sur `servir()` et `Saisie`. Les règles de la station sont dans `src/`, hors de portée du navigateur.
- Les modules partagent `commun.js` et `commun.css` : 4 800 lignes de JavaScript deviennent 2 800.
- Les tuiles remplissent l'écran, et chaque bouton reste visible.

### Retiré
- L'ancien module `caisse/`, que plus rien n'affichait.

## [1.1.0] - 2026-12-14
### Ajouté
- Contrôle d'accès serveur `require_gerant()` (`code/api/_auth_guard.php`) sur tous les endpoints sensibles (`gerant_*`, `mail_service.php`, `valider_donnees.php`) et validation de bornes sur `update_stock.php`.
- Endpoint `/health.php` et healthcheck Docker Compose.
- Tests HTTP authentifiés et test de blocage 403 dans la CI GitHub Actions.
- Cartouche académique **IUT Nice Côte d'Azur · Université Côte d'Azur** (BUT 2), aperçu animé du dashboard & frise des 8 sprints (`assets/dashboard-preview.svg`).

## [1.0.0] - 2026-12-14
### Fusion & remise au propre depuis `sae_management` et `sae_management_programmation` (BUT 2)
- Unification en un dépôt unique (`docs/management/`, `docs/programmation/`, `code/`, `sql/BDD.sql`).
- Externalisation BDD via `.env.example`, migration transparente `bcrypt` dans `auth.php`, requêtes préparées sur transactions/réapprovisionnements, liste blanche sur l'upload de pièces jointes.
- Nettoyage des données de démo dans `sql/BDD.sql`, ajout `Dockerfile`, `docker-compose.yml`, `tests/smoke.php` et CI.
