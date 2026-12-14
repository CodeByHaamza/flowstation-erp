# Module Documents — Messagerie interne

## Description

Le module `documents/` est le système de **messagerie interne simulée** entre le gérant de la station et la direction régionale. Il permet au gérant de rédiger et envoyer des messages avec pièces jointes, et de consulter l'historique de toutes les communications.

---

## Contenu

```
documents/
├── envoyer.php             Interface de composition de message
├── historique.php          Vue de l'historique des messages
├── envoyer_logic.js        Logique d'envoi et upload de fichiers
├── historique_logic.js     Chargement et affichage de l'historique
└── documents_style.css     Mise en forme de l'interface email
```

---

## Fonctionnalités

### Composition et envoi (`envoyer.php`)
- Champ **sujet** du message
- Éditeur de **corps de message** (texte libre)
- Upload de **pièces jointes** multiples (PDF, images, etc.)
  - Les fichiers sont stockés dans `data/uploads/`
  - Les noms de fichiers sont référencés dans l'historique JSON
- Bouton d'envoi → appelle `api/mail_service.php?action=send`
- Le message est ajouté à `data/emails_history.json`

### Historique des messages (`historique.php`)
- Liste chronologique de tous les messages envoyés et reçus
- Affichage : date, heure, sujet, expéditeur/destinataire, aperçu du contenu
- Lien de téléchargement pour chaque pièce jointe
- Données chargées via `api/mail_service.php?action=history`

---

## Stockage

Tous les messages sont stockés dans **`data/emails_history.json`**. Ce fichier contient un tableau d'objets avec :
- `date`, `heure`
- `sujet`, `corps`
- `expediteur` (gérant ou direction)
- `destinataire`
- `pieces_jointes` (tableau de noms de fichiers dans `data/uploads/`)

---

## Interactions API

| Endpoint | Action | Description |
|---|---|---|
| `api/mail_service.php` | `send` | Enregistre le message + déplace les fichiers uploadés |
| `api/mail_service.php` | `history` | Retourne l'historique complet des messages |

---

## Contexte

Ce module simule la **communication officielle** entre la station et sa hiérarchie (direction régionale). Dans un contexte de production, il serait remplacé par une intégration à un vrai client email ou un système de messagerie d'entreprise.
