# Module CCE Paramètres — Configuration des bonus fidélité

## Description

Le module `cce_parametres/` permet au gérant de configurer le **barème de bonus du système de fidélité CCE** (Carte Client Embarquée). Il définit les paliers de récompense accordés aux clients lors de leurs rechargements de carte.

---

## Contenu

```
cce_parametres/
├── cce_parametres.php          Interface HTML des paliers de bonus
├── cce_parametres_logic.js     Logique CRUD des paliers + corbeille
└── cce_parametres_style.css    Mise en forme des tableaux de paliers
```

---

## Fonctionnalités

### Affichage des paliers actifs
- Tableau listant tous les paliers actifs : `tranche (€)` → `bonus (points)`
- Exemple : rechargement ≥ 50 € → +5 points bonus

### Ajout d'un palier
- Formulaire : montant de la tranche (seuil en €) et nombre de points bonus accordés
- Insertion via `api/gerant_tarifs.php?action=update_bonus`

### Suppression d'un palier
- Les paliers supprimés ne sont pas détruits immédiatement : ils sont déplacés dans la table `DeleteBonusCCE` (corbeille)
- Un **trigger MySQL** gère ce déplacement automatiquement

### Corbeille des paliers supprimés
- Section dédiée affichant les paliers supprimés
- Bouton de **restauration** : remet un palier dans `BonusCCE`
- Bouton de **nettoyage** : supprime définitivement la corbeille via `api/cce.php?action=cleanup_deleted_bonuses`

---

## Calcul des bonus côté API

Le calcul s'effectue dans `api/cce.php?action=credit` :

```sql
SELECT bonus FROM BonusCCE
WHERE tranche <= :montant
ORDER BY tranche DESC
LIMIT 1
```

Si aucun palier ne correspond (rechargement inférieur à la plus petite tranche), aucun bonus n'est accordé.

---

## Interactions API

| Endpoint | Action | Description |
|---|---|---|
| `api/gerant_tarifs.php` | `update_bonus` | Ajoute ou modifie un palier |
| `api/gerant_tarifs.php` | `get_all` | Récupère les paliers actifs et supprimés |
| `api/cce.php` | `get_deleted_bonuses` | Liste les paliers dans la corbeille |
| `api/cce.php` | `cleanup_deleted_bonuses` | Vide définitivement la corbeille |

---

## Impact

- Toute modification des paliers est **immédiatement effective** : le prochain rechargement CCE utilisera les nouveaux barèmes
- La corbeille permet de **récupérer un palier supprimé par erreur** sans perte de données
