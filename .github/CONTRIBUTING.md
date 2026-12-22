# Contribuer

```bash
docker compose up --build   # http://localhost:8081
python3 tests/test_http.py http://localhost:8081
```

## Conventions

- **API** : une action se déclare dans `servir()`, avec sa méthode et son rôle. Toute valeur reçue se lit par `Saisie`.
- **Argent et stock** : dans `src/`, toujours dans `en_transaction()`.
- **Vues** : tout texte passe par `e()` en PHP, par `echapper()` en JavaScript.
- **Modules** : ils se parlent par `diffuser()` et `ecouter()`, jamais en fouillant la page du voisin.
- **Commits** : [Conventional Commits](https://www.conventionalcommits.org/fr/) en français, un sujet par commit.
- **Bug corrigé** : un test qui échoue sans la correction.
