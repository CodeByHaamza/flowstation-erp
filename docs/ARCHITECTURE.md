# Architecture

```mermaid
flowchart LR
    subgraph Navigateur
        D["Tableau de bord"] <-- messages --> M["Modules<br/>caisse, pompes, cartes…"]
        A["Automate"]
        T["Terminal client"]
    end
    M & A & T -- JSON --> P["code/api<br/>rôle, saisies"] --> S["src<br/>ventes, cartes, livraisons"] --> B[("MariaDB")]
```

## Les dossiers

| Dossier | Contenu | Servi par Apache |
|---|---|---|
| `code/views/interne/` | le tableau de bord, un dossier par module : une page, un script, un style | oui |
| `code/views/client/` | l'automate (`automate/`) et le terminal de caisse côté client (`tpe.php`) | oui |
| `code/api/` | onze fichiers, un par sujet | oui |
| `code/js/commun.js` | appels à l'API, messages entre modules, affichage | oui |
| `src/` | règles de la station, accès à la base, sessions | non |
| `sql/BDD.sql` | schéma et données de démonstration | non |

## L'API

Chaque fichier déclare ses actions, avec leur méthode et le rôle qu'il faut :

```php
servir([
    'GET releves' => ['gerant', fn () => ['releves' => releves()]],
]);
```

`servir()` ouvre la session, vérifie le rôle et l'origine de la requête, puis répond en JSON. Un refus prévu (`Refus`) porte un message
à afficher tel quel ; toute autre erreur part dans le journal et l'écran n'en montre rien.

| Fichier | Sujet | Rôle |
|---|---|---|
| `connexion` | ouvrir une session | public |
| `automate` | payer, se servir, ranger le pistolet | public |
| `banque` | l'accord de la banque simulée | employé |
| `catalogue` | énergies, produits, cuves | public et employé |
| `cartes` | créer, consulter, créditer, remplacer une carte cliente (CCE) | employé |
| `ventes` | encaisser, ventes du jour, relevés et validation | employé, puis gérant |
| `tarifs`, `livraisons` | prix, fidélité, commandes | gérant (l'employé lit la fidélité et fait avancer les livraisons) |
| `incidents`, `bilans`, `courriels` | le suivi et les échanges avec la direction | gérant |

## Une vente

1. La caisse envoie des articles, des quantités et la répartition du paiement. Pas de prix qui fasse foi.
2. Le serveur recalcule le total depuis la base, et refuse un paiement qui ne tombe pas juste.
3. Chaque part réglée par carte doit correspondre à un accord du terminal, gardé en session dix minutes et utilisable une seule fois.
4. Vente, lignes, stock et débit de la carte cliente sont écrits dans une seule transaction. Le stock est modifié en premier, toujours
   dans le même ordre : deux caisses ne peuvent pas se bloquer l'une l'autre.

Une vente faite à l'automate suit le même chemin : elle apparaît dans la journée de la station.

## Les livraisons

`inactif` (sans date) → `à venir` → `actif` (deux jours ou moins) → `livré`, à partir de 6 h le jour dit. Une cuve à 20 % ou moins
commande seule de quoi se remplir, une fois. Une commande périodique prépare la suivante en arrivant. Il n'y a pas de tâche planifiée :
l'état avance à l'ouverture du tableau de bord.

## Les messages entre modules

Chaque module vit dans un cadre que l'employé déplace et redimensionne. `diffuser(action, données)` parle à tous les autres,
`ecouter({ action: fonction })` reçoit. Les messages d'un autre site sont ignorés.

| Message | Envoyé par | Sens |
|---|---|---|
| `scanner` | étagère du matériel | un article passe devant la caisse |
| `payer` | caisse, cartes | demande un montant au terminal |
| `paiement_ok`, `paiement_refuse` | terminal | la réponse, pour le module qui a demandé |
| `plein_en_caisse` | pompes | un plein attend d'être réglé |
| `pompe_payee`, `pompe_rendue` | caisse | le plein est réglé, ou retiré du panier |
| `ventes_modifiees`, `catalogue_modifie`, `courriels_modifies` | tous | les listes sont à relire |
