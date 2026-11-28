# FaceKredi

Prototype hackathon de microfinance pilote par reconnaissance faciale et agents IA.

## Stack
- **Backend**: Python 3 stdlib (http.server, sqlite3, urllib) + SQLite
- **Frontend**: HTML/CSS/JS vanilla, servi par le backend
- **Face**: capture camera navigateur, descripteur facial simple cote client, comparaison cosine cote backend; verification de presence (2 captures)
- **Agents IA**: 3 agents specialises relies aux donnees reelles; mode deterministe local par defaut, mode LLM optionnel via OPENAI_API_KEY

## Structure
`	ext
C:\FaceKredi
├── backend/
│   ├── app/
│   │   ├── agents/          # agents IA
│   │   ├── core/            # config, utilitaires
│   │   ├── db/              # sqlite, seed
│   │   ├── routes/          # handlers API
│   │   └── services/        # metier, face, auth
│   └── server.py            # point d'entree
├── frontend/
│   ├── assets/
│   ├── css/
│   ├── js/
│   └── index.html
├── data/                    # base SQLite creee au runtime
├── scripts/
│   ├── start.ps1
│   └── stop.ps1
├── .env.example
├── .gitignore
└── README.md
`

## Lancer
### Prerequis
- Python 3.10+ (teste avec Python 3.14)
- Navigateur avec camera (Chrome recommande)

### Demarrage
`powershell
cd C:\FaceKredi
powershell -ExecutionPolicy Bypass -File .\scripts\start.ps1
`
Ouvre http://127.0.0.1:8000

### Arret
`powershell
powershell -ExecutionPolicy Bypass -File .\scripts\stop.ps1
`

## Configuration
Copier .env.example vers .env:
- OPENAI_API_KEY= optionnel. Si vide, agents en mode deterministe explicable.
- OPENAI_MODEL=gpt-4.1-mini ou modele compatible.
- HOST=127.0.0.1
- PORT=8000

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

## Notes demo
- Base SQLite seedee au premier demarrage.
- Les donnees faciales sont des descripteurs numeriques simplifies pour prototype/demo; pour production utiliser SDK biometrique certifie.
- La validation finale de credit reste humaine.
