# Module Tarifs — Gestion des prix et du catalogue

## Description

Le module `tarifs/` permet au gérant de **consulter et modifier l'ensemble des tarifs** de la station : carburants, électricité, et produits boutique. Il gère également la création de nouveaux produits et la configuration du barème de bonus CCE.

Toute modification de tarif est répercutée immédiatement dans les interfaces client (TPE et automate 24/7).

---

## Contenu

```
tarifs/
├── tarifs.php          Interface HTML : liste + modales d'édition
├── tarifs_logic.js     Logique des mises à jour et créations
└── tarifs_style.css    Mise en forme de la liste et des modales
```

---

## Fonctionnalités

### Liste des articles
- Affichage paginé de tous les articles (carburants, tarifs électriques, produits boutique)
- Barre de recherche filtrant par libellé ou code-barres
- Tri par catégorie

### Modification d'un prix
- Clic sur un article → modale d'édition
- Champ prix unitaire (€/litre pour carburant, €/kWh pour électricité, €/unité pour produits)
- Pour les carburants : champ `min_livrable` (volume minimum de livraison lors d'un réapprovisionnement)
- Mise à jour immédiate via `api/gerant_tarifs.php?action=update_price`

### Ajout d'un produit
- Formulaire de création : libellé, code-barres, prix, stock initial, emoji
- Validation et insertion en BDD via `api/gerant_tarifs.php?action=add_product`

### Configuration du minimum CCE
- Définition du montant minimum de rechargement d'une carte CCE
- Stocké dans `data/min_cce.txt` via `api/gerant_tarifs.php?action=update_min_cce`

### Barème de bonus CCE
- Liste des paliers de bonus (tranche en € → nombre de points bonus)
- Ajout, modification et suppression de paliers
- Les paliers supprimés sont récupérables depuis la corbeille (`DeleteBonusCCE`)
- Mise à jour via `api/gerant_tarifs.php?action=update_bonus`

---

## Interactions API

| Endpoint | Action | Description |
|---|---|---|
| `api/gerant_tarifs.php` | `get_all` | Récupère tous les articles avec prix et stock |
| `api/gerant_tarifs.php` | `update_price` | Modifie le prix d'un article existant |
| `api/gerant_tarifs.php` | `add_product` | Crée un nouveau produit en boutique |
| `api/gerant_tarifs.php` | `update_min_cce` | Définit le rechargement minimum CCE |
| `api/gerant_tarifs.php` | `update_bonus` | Met à jour le barème de bonus CCE |

---

## Impact

- Prix modifiés → visibles immédiatement dans `api/get_carburants.php` et `api/get_produits.php`
- Bonus modifiés → appliqués au prochain rechargement CCE
- Nouveau produit → disponible au scan caisse dès la création
