# Module Réapprovisionnement — Gestion des commandes de stock

## Description

Le module `reappro/` permet au gérant de **planifier, suivre et valider les commandes de réapprovisionnement** de la station. Il couvre aussi bien les carburants (en litres) que les produits boutique (en unités).

Ce module est complété par un système de **réapprovisionnement automatique** déclenché par `api/check_alertes_stock.php` lorsque le stock descend sous 20 % de la capacité.

---

## Contenu

```
reappro/
├── reappro.php         Interface HTML maître-détail
├── reappro_logic.js    CRUD et transitions d'état
└── reappro_style.css   Mise en forme en deux panneaux
```

---

## Interface maître-détail

L'interface est organisée en **deux panneaux** :
- **Panneau gauche** : liste des commandes avec filtres (état, date, produit)
- **Panneau droit** : détail de la commande sélectionnée (articles, quantités, dates, état)

---

## Cycle de vie d'une commande

```
inactif ──► a_venir ──► actif ──► termine
  (brouillon)  (planifié)  (livraison  (stock
                            en cours)   mis à jour)
```

| État | Signification |
|---|---|
| `inactif` | Brouillon, pas encore planifié (date non définie) |
| `a_venir` | Commande planifiée pour une date future |
| `actif` | Livraison en cours (date passée, stocks pas encore mis à jour) |
| `termine` | Livraison effectuée, stocks crédités automatiquement |

**Transition automatique** : à chaque appel de `api/gerant_reappro.php`, le système vérifie les dates et fait progresser les états automatiquement.

---

## Fonctionnalités

### Création d'une commande
- Formulaire de sélection des articles (carburant par type + litres, produits par référence + quantité)
- Choix de la date de livraison prévue
- Option de récurrence (intervalle en jours pour les commandes répétitives)

### Modification
- Édition possible uniquement pour les commandes `inactif` ou `a_venir`
- Ajout/suppression d'articles, modification des quantités et de la date

### Application automatique du stock
- Lors du passage en `termine`, les quantités commandées sont **créditées dans les tables de stock** :
  - Carburant → `StockCarburant`
  - Produit → `Produit.stock`

### Réapprovisionnement automatique
Quand `check_alertes_stock.php` détecte un stock critique (≤ 20 %), il crée automatiquement une commande `actif` planifiée à **J+7** avec la quantité nécessaire pour revenir à 100 % de la capacité.

---

## Interactions API

| Endpoint | Action | Description |
|---|---|---|
| `api/gerant_reappro.php` | `get_all_reappros` | Liste toutes les commandes |
| `api/gerant_reappro.php` | `get_reappro_details` | Détail d'une commande spécifique |
| `api/gerant_reappro.php` | `get_all_products` | Catalogue pour la création de commande |
| `api/gerant_reappro.php` | `create_reappro` | Crée une nouvelle commande |
| `api/gerant_reappro.php` | `update_reappro` | Modifie une commande existante |
| `api/gerant_reappro.php` | `change_state` | Change manuellement l'état d'une commande |
