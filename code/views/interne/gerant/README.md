# Views / Interne / Gérant — Modules de pilotage

## Description

Le dossier `gerant/` regroupe tous les modules de **supervision et de pilotage** réservés au gérant de la station. Ces modules ne sont accessibles qu'aux comptes authentifiés avec le flag `is_gerant = 1`.

Le gérant dispose d'une vue complète sur l'activité de la station : gestion des prix, des stocks, des incidents, des commandes de réapprovisionnement, de la communication avec la direction et des bilans qualité.

---

## Modules disponibles

| Module | Dossier | Description |
|---|---|---|
| **Tarifs** | `tarifs/` | Gestion des prix carburants, électricité et produits boutique |
| **Réapprovisionnement** | `reappro/` | Commandes de stock avec planification et états |
| **Incidents** | `incidents/` | Création et suivi des fiches d'incidents |
| **Transactions** | `transactions/` | Vue étendue des transactions avec accès aux détails |
| **CCE Paramètres** | `cce_parametres/` | Configuration des paliers de bonus fidélité |
| **Documents** | `documents/` | Messagerie interne vers la direction régionale |
| **Bilan Qualité** | `bilan_qualite/` | Rapports qualité périodiques |

---

## Accès et sécurité

Chaque page PHP des modules gérant commence par :

```php
session_start();
if (!isset($_SESSION['user_id']) || !$_SESSION['is_gerant']) {
    header('Location: /code/login.php');
    exit;
}
```

Tentative d'accès direct par un employé → redirection vers `login.php`.

---

## Intégration dans le dashboard

Ces modules sont chargés dans des iFrames du tableau de bord principal uniquement si l'utilisateur connecté est gérant. Le commutateur de vue "Employé / Gérant" dans le dashboard permet de basculer entre les deux jeux de modules.

---

## Impact opérationnel

Les actions effectuées dans l'espace gérant ont des effets directs et irréversibles sur les données de l'application :

- **Tarifs** : modification des prix visibles immédiatement par les clients à l'automate et au TPE
- **Réapprovisionnement** : validation d'une livraison → crédit immédiat du stock carburant/produits
- **Relevés** : validation → transfert définitif des transactions du buffer JSON vers la BDD
- **Incidents** : validation → archivage permanent en base de données

Ces opérations constituent le **cycle de clôture journalier** de la station.
