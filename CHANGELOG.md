# Changelog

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
