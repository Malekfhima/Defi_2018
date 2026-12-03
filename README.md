# Solvia // Explorer Survival OS

Assistance numérique d'un explorateur en conditions extrêmes (désert du Namib) :
cockpit de survie mobile, check-lists de sortie, robotique `QrX16` / `CH2019`
et télé-assistance satellite vers le QG **Star Command**.

Le projet est séparé en deux dossiers indépendants :

```
.
├── frontend/   # Application mobile React Native (Expo, TypeScript)
├── backend/    # API Express + Socket.io + Mongoose/MongoDB (port 4000)
└── design/     # Maquettes HTML de référence
```

## Lancer le projet

### 1. Backend (API + WebSockets)

```bash
cd backend
cp .env.example .env
npm install
npm run dev            # http://localhost:4000/api/health
```

MongoDB doit être joignable (par défaut
`mongodb://localhost:27017/namib_survival`). Sans base, l'API démarre en mode
dégradé et répond `503` avec un message explicite.

### 2. Frontend Expo (cockpit)

```bash
cd frontend
cp .env.example .env   # EXPO_PUBLIC_API_URL=http://localhost:4000
npm install
npm start              # Expo Dev Server (QR code pour Expo Go)
npm run android        # émulateur / appareil Android
npm run ios            # simulateur iOS (macOS)
npm run web            # aperçu navigateur
```

Sur un téléphone physique, remplacer `localhost` par l'IP LAN de la machine
(ex. `EXPO_PUBLIC_API_URL=http://192.168.1.20:4000`) puis relancer Expo.

Ouvrir le projet avec l'app **Expo Go** (scan du QR code) ou un émulateur
Android / simulateur iOS. Les écrans sont dans `frontend/src/components`, le
thème (palette sombre / clair / épuré) dans `frontend/src/theme.ts`, la couche
REST/Socket.io dans `frontend/src/api` + `frontend/src/hooks/useSolviaLive.ts`
et les données de secours hors ligne dans `frontend/src/data/cockpitData.ts`.

Le cockpit se connecte automatiquement à l'API : télémétrie, alertes,
check-lists et trames satellite en temps réel. Si l'API est injoignable,
l'interface bascule sur les données de démonstration et affiche
`SAT • HORS LIGNE`.

### Raccourcis depuis la racine

```bash
npm run install:all    # installe frontend + backend
npm run dev:back       # API sur :4000
npm run dev:front      # Expo Dev Server
npm run dev:web        # cockpit dans le navigateur
npm run typecheck      # vérification TypeScript du frontend
npm run build:web      # export statique web → frontend/dist
npm run deploy         # stack Docker complète (MongoDB + API + cockpit)
npm run deploy:down     # arrêt de la stack
npm run deploy:logs    # journaux des conteneurs
```

## Déploiement

### Stack Docker (API + MongoDB + cockpit web)

```bash
cp .env.example .env          # ports, CORS, simulateur
docker compose up -d --build  # → cockpit http://localhost:8080
```

La stack démarre trois services :

- **mongo** : MongoDB 7, volume persistant `mongo-data` et healthcheck.
- **api** : image Node de production (`backend/Dockerfile`), healthcheck
  `/api/health`, seed idempotent et simulateur au démarrage.
- **web** : build Expo web (`npx expo export`) servi par nginx
  (`frontend/nginx.conf`), qui proxifie `/api` et `/socket.io` vers l'API. Le
  cockpit est donc en même origine, sans CORS.

Vérifications :

```bash
curl http://localhost:8080/api/health
curl http://localhost:8080/api/telemetry/latest
docker compose ps          # api + web + mongo « healthy »
docker compose logs -f api
```

Avant une mise en ligne publique : placez un reverse proxy TLS (Caddy, Traefik,
nginx) devant le port `8080`, restreignez `CORS_ORIGIN` à l'origine du cockpit
si l'API est appelée en cross-origin, sauvegardez le volume `mongo-data` et
n'exposez `API_PORT` que si des apps natives doivent joindre l'API.

### Application mobile (Android / iOS)

Les identifiants sont déjà configurés (`com.solvia.explorer`, schéma `solvia`)
et les profils de build sont dans `frontend/eas.json`.

```bash
cd frontend
npx eas-cli login
EXPO_PUBLIC_API_URL=https://api.votre-domaine.tld npx eas-cli build --profile production
npx eas-cli submit --profile production --platform android
npx eas-cli submit --profile production --platform ios
```

`EXPO_PUBLIC_API_URL` est intégré au bundle : chaque profil de build doit
pointer vers une API HTTPS joignable depuis les appareils.

### Variables d'environnement

| Fichier | Variable | Rôle |
| --- | --- | --- |
| `.env` (racine) | `API_PORT` / `WEB_PORT` | Ports publics de l'API et du cockpit web |
| `.env` (racine) | `CORS_ORIGIN` | Origines autorisées, séparées par des virgules |
| `.env` (racine) | `SIMULATOR_ENABLED` | Active la boucle de télémétrie |
| `frontend/.env` | `EXPO_PUBLIC_API_URL` | URL de l'API pour Expo (vide = même origine) |
| `backend/.env` | `MONGO_URI`, `PORT`, `VIGILANCE_TIMEOUT_MS`… | Voir `backend/README.md` |

## Écrans de l'application

- **Cockpit Survie** : état nominal / alerte coup de chaleur, télémétrie
  environnementale, radar GPS, rappel de la mule `QrX16`, sentinelle `CH2019`.
- **Paquetage** : profils `Sortie courte (4h)` / `Raid QrX16 (4j)`, jauge de
  conformité, double validation du paquetage, protocoles de camp.
- **Audio** : lecture des MP3 de l'appareil (bibliothèque audio Android via
  `READ_MEDIA_AUDIO`, sélecteur de fichiers système sur iOS et web) avec
  permissions demandées au runtime.
- **Star Command** : biométrie automatique, capteur anti-malaise avec compte à
  rebours SOS, flux satellite et synchronisation QG.

Trois modes d'affichage sont disponibles dans l'en-tête : **Sombre**, **Light**
et **Épuré** (masque la télémétrie secondaire pour économiser la batterie).

## Fonctionnalités backend

- Télémétrie temps réel (sol, air, hygrométrie, vent, GPS, biométrie, robots).
- Risque thermique calculé côté serveur + recommandation d'action
  (`air ≥ 45 °C` et `hygrométrie ≤ 15 %` ⇒ risque de coup de chaleur).
- Alertes critiques : coup de chaleur, serpent détecté par CH2019, baisse de
  vigilance, batterie robot faible.
- Check-lists `short_walk` / `raid_4_days` avec conformité dynamique
  `READY` / `BLOCKED` (présence, état, quantités d'eau, seuils batterie).
- Cycle de vigilance avec escalade SOS automatique vers Star Command.
- Trames satellite avec latence simulée, retry, historique et accusé de réception.
- Simulateur de conditions désertiques et de scénarios d'alerte déclenchables.

Documentation complète (endpoints, payloads, événements WebSocket) :
[`backend/README.md`](backend/README.md).

> Le cockpit est branché sur l'API REST / Socket.io. Les données locales de
> `frontend/src/data/cockpitData.ts` ne servent plus que de repli lorsque l'API
> est injoignable (mode démonstration, badge `SAT • HORS LIGNE`).
