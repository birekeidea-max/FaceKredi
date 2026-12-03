# FaceKredi Mobile

Application Expo / React Native connectée au backend Python FaceKredi.

## Configuration de l’API

L’application lit d’abord la variable d’environnement :

```bash
EXPO_PUBLIC_API_URL=https://api.facekredi.com
```

- En local : `EXPO_PUBLIC_API_URL=http://<IP-DU-PC>:8000`
- En production : URL HTTPS publique du backend, **sans `/api` à la fin**
- L’adresse n’est plus exposée dans l’interface : elle est lue depuis
  l’environnement au démarrage de l’application.

Le code ajoute lui-même les chemins `/api/...`. Par exemple, avec
`EXPO_PUBLIC_API_URL=https://api.facekredi.com`, l’application appelle
`https://api.facekredi.com/api/dashboard`.

## Démarrage local

1. Lancer le backend :

```powershell
cd C:\FaceKredi
powershell -ExecutionPolicy Bypass -File .\scripts\start.ps1
```

Si `python` est bloqué par le shim Microsoft Store, utiliser ce script ou
l’exécutable Python installé explicitement.

2. Vérifier l’API :

```text
http://127.0.0.1:8000/api/health
```

3. Dans Snack / Expo Go, utiliser l’adresse Wi-Fi du PC si nécessaire :

```text
http://10.0.0.184:8000
```

Le téléphone et le PC doivent être sur le même réseau. Le backend écoute sur
`0.0.0.0` pour accepter les connexions du réseau local.

## Fonctions branchées sur le backend

- Tableau de bord et statistiques : `GET /api/dashboard`
- Membres et historique : `GET /api/members`, `GET /api/members/{id}/history`
- Création d’un membre : `POST /api/members`
- Enrôlement facial : `POST /api/face/enroll`
- Identification faciale simulée : `POST /api/face/identify`
- Dépôt d’épargne : `POST /api/transactions/deposit`
- Simulation de crédit : `POST /api/loans/simulate`
- Demande de prêt : `POST /api/loans/request`
- Décision : `POST /api/loans/{id}/approve`
- Remboursement : `POST /api/loans/{id}/repay`

Aucun profil n’est créé automatiquement au démarrage. Le bouton
**Profils démo** crée explicitement des profils via l’API uniquement si la base
est vide.

## Caméra et Face ID

- La création d’un membre ouvre la caméra pour capturer sa Face ID.
- L’identification ouvre la caméra puis envoie la capture au service de
  reconnaissance.
- La capture utilise `expo-image-picker` (`launchCameraAsync`).

## Limites de la démonstration

- Le contrôle de présence et la comparaison faciale restent simulés côté
  backend.
- Les descripteurs faciaux sont simplifiés ; ce n’est pas une biométrie
  certifiée pour la production.
- Les agents IA produisent des recommandations, mais la décision de crédit
  reste humaine.
