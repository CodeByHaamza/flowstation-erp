# Module Incidents — Fiches d'incidents

## Description

Le module `incidents/` permet la **création, la consultation et le suivi des fiches d'incidents** survenus à la station. Il couvre tous les types d'incidents : problèmes client, défaillances d'équipements, incidents de sécurité ou autres événements notables.

Le système utilise une stratégie de **double stockage** : les fiches créées sont d'abord placées dans un buffer CSV local avant d'être validées définitivement en base de données.

---

## Contenu

```
incidents/
├── incidents.php           Interface HTML : liste + formulaire
├── incidents_logic.js      Logique CRUD et validation
└── incidents_style.css     Mise en forme des fiches et formulaires
```

---

## Fonctionnalités

### Liste des incidents
- Affichage de toutes les fiches : validées (BDD) et en attente (CSV)
- Statut visuel distinguant les fiches validées des fiches en attente
- Filtres par type, date, état

### Création d'une fiche
- Champs : type (CLIENT / ÉQUIPEMENT / SÉCURITÉ / AUTRE), description de l'incident, solution apportée
- La fiche est d'abord enregistrée dans `data/incidents_attente.csv` (statut `pending`)
- Accessible par tous les employés depuis le module incidents

### Modification et validation
- Modification possible des fiches en attente (CSV)
- Validation définitive → injection dans la table `FicheIncident` de la BDD
- Une fiche validée ne peut plus être modifiée

---

## Double stockage CSV + BDD

```
Création fiche
    │
    ▼
data/incidents_attente.csv  (statut: pending)
    │
    [Validation gérant]
    │
    ▼
FicheIncident (BDD)  (statut: validated)
```

**Avantages** :
- Création rapide même en cas d'indisponibilité BDD momentanée
- Traçabilité complète des incidents avant validation
- Possibilité de corriger une fiche avant archivage définitif

---

## Interactions API

| Endpoint | Action | Description |
|---|---|---|
| `api/gerant_incidents.php` | `list` | Liste fusionnée BDD + CSV |
| `api/gerant_incidents.php` | `create` | Crée une fiche dans le CSV |
| `api/gerant_incidents.php` | `update` | Modifie une fiche dans le CSV |
| `api/gerant_incidents.php` | `validate` | Injecte la fiche en BDD et la retire du CSV |
