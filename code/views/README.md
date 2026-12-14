# Views — Couche d'interface utilisateur

## Description

Le dossier `views/` contient l'intégralité des interfaces graphiques de l'application **FlowStation**. Il est organisé selon le principe de **séparation des espaces utilisateur** : les interfaces publiques (sans authentification) sont isolées des interfaces internes (réservées au personnel authentifié).

Chaque vue est une page PHP autonome qui :
- Génère le HTML de la page
- Embarque sa propre feuille de style CSS
- Embarque sa propre logique JavaScript (via `fetch()` pour les appels API)
- Peut communiquer avec les autres vues via `window.postMessage()`

---

## Structure

```
views/
├── client/         Interfaces publiques — accessibles sans connexion
│   ├── tpe.php             Caisse comptoir (TPE)
│   └── automate/           Borne automatique 24h/24
│
└── interne/        Interfaces authentifiées — employé et gérant
    ├── dashboard/          Tableau de bord central (conteneur iFrames)
    ├── employe/            Modules réservés aux employés
    └── gerant/             Modules réservés au gérant
```

---

## Philosophie architecturale

### Architecture en mosaïque d'iFrames

Le tableau de bord interne (`interne/dashboard/`) charge chaque module fonctionnel dans une **iFrame indépendante**. Cette approche offre plusieurs avantages :

- **Isolation** : une erreur dans un module n'affecte pas les autres
- **Navigation sans rechargement** : seules les iFrames concernées sont rafraîchies
- **Séparation des responsabilités** : chaque module a son propre cycle de vie JS/CSS
- **Flexibilité** : disposition drag-and-drop configurable par l'utilisateur

### Communication inter-modules

Les modules communiquent via l'API `window.postMessage()` du navigateur. Le dashboard joue le rôle de **bus de messages** central qui relaie les signaux entre iFrames.

### Pas de framework front-end

Toutes les interfaces sont développées en **Vanilla JavaScript** (ES6+), CSS3, et HTML5 sans dépendance à React, Vue ou Angular. Les requêtes HTTP vers l'API utilisent l'API native `fetch()`.

---

## Espace client vs espace interne

| Critère | `client/` | `interne/` |
|---|---|---|
| Authentification | Non requise | Session PHP obligatoire |
| Rôle | Clients de la station | Employés et gérant |
| Point d'entrée | `index.php` (portail) | `login.php` → `dashboard.php` |
| Communication inter-modules | Non (pages indépendantes) | Oui (via postMessage) |
| Accès API | Endpoints publics | Endpoints publics + protégés |
