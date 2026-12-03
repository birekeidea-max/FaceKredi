# FaceKredi

Plateforme de microfinance pilotée par reconnaissance faciale et agents IA.

## Stack
- **Backend**: Python 3 stdlib (http.server, sqlite3, urllib) + SQLite
- **Frontend web**: HTML/CSS/JS vanilla, servi par le backend
- **Application mobile**: React Native / Expo (Snack), connectée à la même API
- **Face**: capture caméra navigateur, descripteur facial simplifié, comparaison cosine côté backend; contrôle de présence simulé pour la démonstration
- **Agents IA**: 3 agents spécialisés reliés aux données réelles; mode déterministe local par défaut, mode LLM optionnel via `OPENAI_API_KEY`

## Structure
```text
C:\FaceKredi
├── backend/
│   ├── app/
│   │   ├── agents/          # agents IA
│   │   ├── core/            # config, utilitaires
│   │   ├── db/              # sqlite, schéma
│   │   ├── routes/          # handlers API
│   │   └── services/        # métier, face, auth
│   ├── data/                # base SQLite créée au runtime
│   └── server.py            # point d'entrée
├── frontend/
│   ├── assets/
│   ├── css/
│   ├── js/
│   └── index.html
├── snack/
│   ├── App.js               # application Expo / React Native
│   ├── README.md            # configuration de l'API mobile
│   └── .env.example
├── scripts/
│   ├── start.ps1
│   └── stop.ps1
├── .env.example
├── .gitignore
└── README.md
```

## Lancer
### Prérequis
- Python 3.10+ (testé avec Python 3.14)
- Navigateur avec caméra (Chrome recommandé)
- Pour le mobile : Expo Go ou l'aperçu Snack

### Démarrage web
```powershell
cd C:\FaceKredi
powershell -ExecutionPolicy Bypass -File .\scripts\start.ps1
```
Ouvre http://127.0.0.1:8000

### Arrêt
```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\stop.ps1
```

## Configuration
Copier `.env.example` vers `.env`:
- `OPENAI_API_KEY=` optionnel. Si vide, agents en mode déterministe explicable.
- `OPENAI_MODEL=gpt-4.1-mini` ou modèle compatible.
- `HOST=0.0.0.0` pour accepter les connexions du réseau local (téléphone Expo Go) ; `127.0.0.1` pour un accès local uniquement.
- `PORT=8000`
- `DB_PATH=backend/data/facekredi.db` par défaut.

## API principales
- GET /api/health
- GET /api/dashboard
- GET /api/members
- POST /api/members
- POST /api/face/enroll
- POST /api/face/identify
- POST /api/transactions/deposit
- POST /api/loans/simulate
- POST /api/loans/request
- POST /api/loans/{id}/approve
- POST /api/loans/{id}/repay
- GET /api/members/{id}/history

## Application mobile
Le code Expo est dans `snack/App.js`. Il utilise le backend comme source de
vérité pour les membres, le tableau de bord, le Face ID, les dépôts, les
simulations, les demandes de prêt, les décisions et les remboursements.

Définir l'URL publique du backend avant le déploiement :

```bash
EXPO_PUBLIC_API_URL=https://api.facekredi.com
```

- En local : `EXPO_PUBLIC_API_URL=http://<IP-DU-PC>:8000`
- L'URL ne doit pas finir par `/api` : l'application ajoute elle-même `/api/...`.
- L'écran **API** de l'application permet aussi de saisir et tester une adresse.

Projet Snack : https://snack.expo.dev/@birekeidea/facekredi-mobile

Voir `snack/README.md` pour le détail des routes utilisées.

## Notes démo
- Aucun membre n'est créé automatiquement au démarrage. Le bouton
  **Profils démo** crée explicitement des profils via l'API uniquement si la
  base est vide.
- Les données faciales sont des descripteurs numériques simplifiés pour la
  démonstration ; pour la production, utiliser un SDK biométrique certifié.
- La validation finale de crédit reste humaine.
