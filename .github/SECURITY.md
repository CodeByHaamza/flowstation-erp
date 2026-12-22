# Sécurité

Une faille se signale en privé, par l'onglet
[Security → Report a vulnerability](https://github.com/CodeByHaamza/flowstation-erp/security/advisories/new).

## Ce que le projet garantit

- Les mots de passe et les codes des cartes sont stockés avec bcrypt. Cinq erreurs bloquent le compte ou la carte dix minutes.
- Les prix et les totaux sont calculés par le serveur. Le navigateur n'annonce que des articles et des quantités.
- Une vente par carte n'est enregistrée qu'après l'accord du terminal, et un accord ne sert qu'une fois.
- Les droits du gérant sont relus dans la base à chaque action.
- Une requête venue d'un autre site est refusée.

## Ce qu'il ne garantit pas

- La banque est simulée : aucune vraie carte n'est lue, et le code `1234` est toujours accepté.
- Les comptes de démonstration ont des mots de passe connus : à changer avant toute mise en ligne.
- L'automate est public, comme dans une vraie station : il doit rester sur le réseau de la station.
