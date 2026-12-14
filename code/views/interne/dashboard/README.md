# Views / Interne / Dashboard — Tableau de bord central

## Description

Le `dashboard/` est le **cœur de l'interface interne** de FlowStation. Il sert de **conteneur principal** pour tous les modules fonctionnels, qu'il charge dans des iFrames organisées en mosaïque configurable.

C'est la première page affichée après une connexion réussie. Elle s'adapte dynamiquement selon le rôle de l'utilisateur connecté.

---

## Contenu

```
dashboard/
├── dashboard.php           Structure HTML : grille de widgets iFrame
├── dashboard_logic.js      Logique complète du dashboard
└── dashboard_style.css     Mise en forme de la grille et des widgets
```

---

## Fonctionnalités de `dashboard.php`

### Vérification de session
À chaque chargement, le dashboard vérifie la session PHP. Si aucune session valide n'est trouvée, l'utilisateur est redirigé vers `login.php`.

### Affichage conditionnel par rôle
- Si `$_SESSION['is_gerant'] == 0` : affichage des modules employé uniquement
- Si `$_SESSION['is_gerant'] == 1` : tous les modules sont disponibles, avec un commutateur de vue "Employé / Gérant"

### Grille de widgets
- Chaque widget est une `<iframe>` pointant vers un module PHP
- Disposition en **colonnes gauche/droite** configurable
- Persistance de la disposition dans le `localStorage` du navigateur

---

## Fonctionnalités de `dashboard_logic.js`

### Drag-and-drop
Les widgets peuvent être **déplacés** dans la grille par glisser-déposer. La nouvelle disposition est sauvegardée automatiquement.

### Redimensionnement
Les iFrames sont redimensionnables. La taille est persistée dans `localStorage`.

### Commutateur de rôle
Un bouton permet au gérant de **basculer entre la vue employé et la vue gérant** sans se déconnecter.

### Vérification automatique des stocks
À intervalles réguliers, le dashboard appelle `api/check_alertes_stock.php`. Si un stock carburant est critique (≤ 20 % de la capacité), une **alerte visuelle** est affichée dans la barre de navigation.

### Bus de communication postMessage
Le dashboard écoute les messages envoyés par les iFrames enfants et les redistribue :

| Signal reçu | Émetteur | Action du dashboard |
|---|---|---|
| `START_PAYMENT` | `iframe-scan` | Ouvre le panneau TPE virtuel |
| `FREE_PUMP` | `iframe-scan` | Relaie vers `iframe-pompes` |
| `RELOAD_TRANSACTIONS` | `iframe-scan`, `iframe-pompes` | Relaie vers `iframe-transactions` |
| `HW_SCAN` | Hardware simulé | Relaie vers `iframe-scan` |

---

## Impact sur l'architecture

Le dashboard est le **seul point d'entrée** de l'espace interne. Supprimer ou modifier ce fichier affecterait l'ensemble des modules employé et gérant. Toute la logique de routage, de sécurité et de communication inter-modules passe par lui.
