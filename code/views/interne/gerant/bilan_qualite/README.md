# Module Bilan Qualité — Rapports périodiques

## Description

Le module `bilan_qualite/` permet au gérant de **créer, sauvegarder et consulter des rapports qualité périodiques** sur l'activité de la station. Ces bilans agrègent des indicateurs clés (transactions, stocks, incidents) et permettent au gérant d'annoter ses observations et de signer le rapport.

---

## Contenu

```
bilan_qualite/
├── bilan_qualite.php           Interface HTML du rapport
├── bilan_qualite_logic.js      Logique de génération et sauvegarde
└── bilan_qualite_style.css     Mise en forme du rapport
```

---

## Fonctionnalités

### Génération du rapport
- Agrégation automatique des données de la période :
  - Volume et montant total des transactions (CB, CCE, espèces)
  - Niveaux de stock carburant actuels
  - Nombre et types d'incidents signalés
  - Résumé des réapprovisionnements effectués

### Annotations du gérant
- Champs libres pour les observations, commentaires et actions correctives
- Champ signature (nom du gérant + date)

### Sauvegarde des brouillons
- Possibilité de sauvegarder un rapport en cours de rédaction (statut `brouillon`)
- Les brouillons sont récupérables à la prochaine ouverture du module

### Consultation des bilans antérieurs
- Liste des rapports précédemment enregistrés
- Affichage en lecture seule des bilans finalisés

---

## Interactions API

| Endpoint | Description |
|---|---|
| `api/api_bilan_qualite.php` | CRUD complet des bilans (création, lecture, mise à jour, finalisation) |
| `api/get_transactions.php` | Données de transactions pour l'agrégation |
| `api/get_pompes.php` | Niveaux de stock pour le rapport |
| `api/gerant_incidents.php` | Incidents de la période |

---

## Contexte

Ce module répond à une exigence de **traçabilité et de reporting** pour la direction régionale. Les bilans qualité finalisés peuvent être transmis via le module `documents/` en pièce jointe à la direction.
