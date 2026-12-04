# FaceKredi Mobile

Application Expo / React Native connectée au backend Python FaceKredi.

## URL Expo Go

Ouvrir dans Expo Go : https://snack.expo.dev/@birekeidea/facekredi-mobile
Depuis Snack, utiliser **Open in Expo Go** ou scanner le QR code avec
l'application Expo Go.

## Dépendances Snack

Le projet Snack utilise Expo SDK 56. Dépendances à conserver dans
`package.json` :

```json
{
  "expo-image-picker": "~56.0.25",
  "expo-image-manipulator": "~56.0.26"
}
```

## Configuration de l’API

Par défaut, l’application Snack / Expo Go utilise déjà l’API de production
(`https://facekredi-sable.vercel.app`) : aucune configuration n’est nécessaire
pour le jury. La variable suivante permet de la remplacer :

```bash
EXPO_PUBLIC_API_URL=https://facekredi-sable.vercel.app
```

- En local : `EXPO_PUBLIC_API_URL=http://<IP-DU-PC>:8000`
- En production : URL HTTPS publique du backend, **sans `/api` à la fin**
- L’adresse n’est plus exposée dans l’interface : elle est lue depuis
  l’environnement au démarrage de l’application.

Le code ajoute lui-même les chemins `/api/...`. Par exemple, avec
`EXPO_PUBLIC_API_URL=https://facekredi-sable.vercel.app`, l’application appelle
`https://facekredi-sable.vercel.app/api/dashboard`.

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

3. Depuis Expo Go, l’application déduit automatiquement l’IP du PC à partir
   de l’adresse du serveur Expo. Si besoin, forcer l’adresse :

```bash
EXPO_PUBLIC_API_URL=http://10.0.0.113:8000
```

Le téléphone et le PC doivent être sur le même réseau. Le backend écoute sur
`0.0.0.0` pour accepter les connexions du réseau local. Si la connexion est
bloquée, autoriser Python (ou le port 8000) dans le pare-feu Windows.

## Fonctions branchées sur le backend

- Tableau de bord et statistiques : `GET /api/dashboard`
- Membres et historique : `GET /api/members`, `GET /api/members/{id}/history`
- Création d’un membre : `POST /api/members`
- Suppression d’un membre : `DELETE /api/members/{id}` (cascade sur ses données)
- Enrôlement facial : `POST /api/face/enroll`
- Identification faciale : `POST /api/face/identify` (réelle avec Face++, sinon simulée)
- Dépôt d’épargne : `POST /api/transactions/deposit`
- Simulation de crédit : `POST /api/loans/simulate`
- Demande de prêt : `POST /api/loans/request` (montant, délai, pourcentage et
  total à rembourser saisis manuellement)
- Décision : `POST /api/loans/{id}/approve`
- Remboursement : `POST /api/loans/{id}/repay`

Aucun profil n’est créé automatiquement au démarrage. Le bouton
**Profils démo** crée explicitement des profils via l’API uniquement si la base
est vide.

## Caméra et Face ID

- La création d’un membre ouvre la caméra pour capturer sa Face ID.
- L’identification ouvre la caméra puis envoie la capture au service de
  reconnaissance.
- La capture utilise `expo-image-picker` (`launchCameraAsync`) puis
  `expo-image-manipulator` pour redimensionner et compresser la photo.
- L’image est transmise en base64 au backend, sous la limite de 2 Mo imposée
  par Face++.

## Authentification faciale réelle

Le mode réel se configure **sur le backend**, pas dans l’application mobile :

```bash
# auto active Face++ dès que les deux clés sont présentes.
FACE_PROVIDER=auto
FACE_API_KEY=...
FACE_API_SECRET=...
FACE_API_THRESHOLD=75
```

- Avec `FACE_PROVIDER=auto` et les deux clés, le backend passe en mode réel.
- Sans clés, le backend garde le mode démonstration.
- `FACE_PROVIDER=facepp` force le mode réel et échoue explicitement sans clés.
- En mode réel, la photo capturée est envoyée au backend puis à Face++. Prévoyez
  l’information et le consentement des utilisateurs.
- Les clés Face++ ne doivent jamais être placées dans `EXPO_PUBLIC_*`.
- Sur Vercel, ne mettre que `EXPO_PUBLIC_API_URL` côté frontend. Les secrets
  Face++ doivent être sur l’hébergeur du backend.

## Limites de la démonstration

- En mode `local`, le contrôle de présence et la comparaison faciale restent
  simulés côté backend.
- En mode `facepp`, la comparaison est réelle ; le contrôle de présence reste
  simplifié et doit être renforcé pour la production.
- Les agents IA produisent des recommandations, mais la décision de crédit
  reste humaine.
