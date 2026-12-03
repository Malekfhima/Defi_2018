# Solvia // Explorer Survival OS — Backend

API temps réel du cockpit de survie : télémétrie désertique, état des robots
`QrX16` / `CH2019`, check-lists de sortie, alertes critiques et télé-assistance
satellite vers le QG **Star Command**.

Stack : **Node.js (ES modules) + Express 4 + Socket.io 4 + Mongoose 8 + MongoDB**.

## 1. Démarrage

```bash
cd backend
cp .env.example .env        # PORT=4000, MONGO_URI=mongodb://localhost:27017/namib_survival
npm install
# MongoDB doit être joignable (ex. `mongod --dbpath ./data` ou Docker) :
npm run dev                 # ou: npm start
```

Au démarrage le serveur :

1. écoute immédiatement sur le port (health-check disponible même sans MongoDB) ;
2. tente la connexion MongoDB (5 essais) puis seed la télémétrie et les deux
   profils de check-list ;
3. lance la boucle de simulation (une mesure toutes les 5 s par défaut).

> Sans MongoDB, l'API répond **503 `DATABASE_UNAVAILABLE`** avec un message
> explicite ; le serveur reste actif et se reconnecte sans redémarrage.

Vérifier :

```bash
curl http://localhost:4000/api/health
```

### 1.1 Docker / production

```bash
docker build -t solvia-api .
docker run --rm -p 4000:4000 \
  -e MONGO_URI=mongodb://hote:27017/namib_survival \
  -e CORS_ORIGIN=https://cockpit.votre-domaine.tld \
  solvia-api
# ou, avec MongoDB et le cockpit web, depuis la racine :
# docker compose up -d --build
```

L'image tourne en `NODE_ENV=production`, sans dépendances de dev, sous
l'utilisateur `node` et avec un healthcheck sur `/api/health`. En production,
restreignez `CORS_ORIGIN` et placez l'API derrière un reverse proxy TLS
(l'application mobile et le cockpit web utilisent aussi Socket.io, donc le
proxy doit laisser passer les WebSockets).

## 2. Organisation

```
backend/
├── server.js                       # Express + Socket.io + boot + seed + shutdown
├── .env.example
└── src/
    ├── config/db.js                # Mongoose, retries, mode dégradé
    ├── config/env.js               # Variables d'environnement normalisées
    ├── data/checklistSeed.js       # Profils de sortie + télémétrie initiale
    ├── models/
    │   ├── Telemetry.js
    │   ├── Alert.js
    │   ├── MissionChecklist.js
    │   └── StarCommandFrame.js
    ├── routes/                     # telemetry, alerts, checklist, starCommand
    ├── controllers/                # validation HTTP + réponses
    ├── services/
    │   ├── riskEngine.js           # risque thermique + recommandation
    │   ├── checklistService.js     # conformité READY / BLOCKED
    │   ├── starCommandService.js   # trames, latence satellite, escalade
    │   ├── vigilanceService.js     # cycle de vigilance + escalade SOS
    │   └── simulator.js            # télémétrie + scénarios d'alerte
    ├── sockets/telemetrySocket.js  # connexions, rooms, commandes robot
    ├── seed/seed.js                # seed idempotent
    └── middleware/                 # asyncHandler, requireDb, errorHandler
```

## 3. API REST

Toutes les réponses d'erreur ont la forme :

```json
{ "error": "VALIDATION_ERROR", "message": "…", "details": ["…"] }
```

### 3.1 Télémétrie

| Méthode | Route | Description |
| --- | --- | --- |
| GET | `/api/telemetry/latest` | Dernière mesure + risque calculé |
| GET | `/api/telemetry/history?limit=60&from=…&to=…` | Historique chronologique (max 500) |
| POST | `/api/telemetry` | Injection d'une mesure capteur (le risque est recalculé serveur) |

Exemple `POST /api/telemetry` :

```json
{
  "environment": {
    "soilTempC": 70,
    "airTempC": 47,
    "humidityPct": 8,
    "windKmh": 35,
    "windDirection": "SO"
  },
  "position": { "lat": -24.636, "lng": 15.312, "headingDeg": 42 },
  "robots": {
    "qrX16": { "status": "active", "batteryPct": 84, "payloadKg": 68 },
    "ch2019": { "status": "active", "batteryPct": 62, "perimeterM": 25 }
  },
  "physiology": {
    "heartRateBpm": 128,
    "cadenceKmh": 2.4,
    "hydrationPct": 64,
    "coreTempC": 39.2,
    "vigilanceScore": 74
  }
}
```

Réponse : `201 { "data": { "id", "recordedAt", "environment", "position", "robots", "physiology", "risk": { "thermalLevel": "extreme", "heatstrokeRisk": true, "recommendation": "REPORTER LE DÉPART …", "flags": ["COUP_DE_CHALEUR", …] } } }`

### 3.2 Alertes

| Méthode | Route | Description |
| --- | --- | --- |
| GET | `/api/alerts/active` | Alertes non acquittées |
| GET | `/api/alerts/history?limit=50&type=&status=` | Historique |
| POST | `/api/alerts/simulate` | Déclenche un scénario |
| PATCH | `/api/alerts/:id/ack` | Acquitte une alerte |

Scénarios acceptés par `POST /api/alerts/simulate` :
`heatstroke`, `snake` (alias `snake_ch2019`), `vigilance`, `equipment_warning`, `clear`.

```bash
curl -X POST http://localhost:4000/api/alerts/simulate \
  -H 'Content-Type: application/json' -d '{"type":"heatstroke"}'
curl -X POST http://localhost:4000/api/alerts/simulate \
  -H 'Content-Type: application/json' -d '{"type":"clear"}'
```

Acquittement :

```bash
curl -X PATCH http://localhost:4000/api/alerts/<ALERT_ID>/ack \
  -H 'Content-Type: application/json' -d '{"operator":"Explorateur Solvia"}'
```

### 3.3 Check-lists

| Méthode | Route | Description |
| --- | --- | --- |
| GET | `/api/checklist?mode=short_walk` | Profil + items + camp + `compliance` |
| PATCH | `/api/checklist/:id` | Met à jour un item ou une tâche de camp |
| POST | `/api/checklist/reset` | Réinitialise depuis le seed |

`:id` accepte l'`_id` Mongo du document **ou** la clé d'item (`water`, `radio`,
`gps`, `medkit`, `solar_charger`, `beacon`) avec `mode` en query. La conformité
est recalculée à chaque écriture (`READY` / `BLOCKED` + `blockers`).

```bash
# Recharge d'eau pour le raid 4 jours
curl -X PATCH "http://localhost:4000/api/checklist/water?mode=raid_4_days" \
  -H 'Content-Type: application/json' -d '{"quantity":8,"present":true,"operational":true}'

# Batterie GPS
curl -X PATCH "http://localhost:4000/api/checklist/gps?mode=raid_4_days" \
  -H 'Content-Type: application/json' -d '{"batteryPct":80}'

# Tâche de protocole camp (via l'_id du document ou le mode)
curl -X PATCH "http://localhost:4000/api/checklist/raid_4_days?mode=raid_4_days" \
  -H 'Content-Type: application/json' -d '{"campTaskKey":"solar-cleaning","done":true}'

# Réinitialisation
curl -X POST http://localhost:4000/api/checklist/reset \
  -H 'Content-Type: application/json' -d '{"mode":"raid_4_days","scope":"all"}'
```

### 3.4 Star Command

| Méthode | Route | Description |
| --- | --- | --- |
| GET | `/api/star-command/frames?limit=50&status=&type=` | File/historique des trames |
| POST | `/api/star-command/sync` | Force un rapport télémétrique vers le QG |
| POST | `/api/star-command/vigilance-check` | Cycle de vigilance (`start` / `confirm`) |

```bash
curl -X POST http://localhost:4000/api/star-command/sync \
  -H 'Content-Type: application/json' -d '{"type":"manual_sync","note":"Point de situation"}'

# Lance le compte à rebours (30 s par défaut) → escalade SOS sans réponse
curl -X POST http://localhost:4000/api/star-command/vigilance-check \
  -H 'Content-Type: application/json' -d '{"action":"start"}'

# L'explorateur confirme sa conscience
curl -X POST http://localhost:4000/api/star-command/vigilance-check \
  -H 'Content-Type: application/json' -d '{"action":"confirm","score":88}'
```

Chaque trame possède `link.status` (`queued` → `transmitting` → `delivered` ou
retry puis `failed`), `link.latencyMs`, `ack`, et éventuellement `vigilance`.

## 4. WebSocket (Socket.io)

Connexion client :

```js
import { io } from 'socket.io-client';
const socket = io('http://localhost:4000', { transports: ['websocket'] });

socket.on('telemetry:update', (telemetry) => console.log(telemetry));
socket.on('alert:triggered', (alert) => console.log(alert));
socket.on('alert:updated', (alert) => console.log(alert));
socket.on('starcommand:frame', (frame) => console.log(frame.link.status));
socket.on('robot:update', (robot) => console.log(robot));
socket.emit('room:join', { room: 'star-command' });
```

| Événement | Sens | Contenu |
| --- | --- | --- |
| `connection:ready` | serveur → client | `socketId`, `serverTime`, rooms, événements |
| `telemetry:update` | serveur → tous | mesure complète + `risk` |
| `alert:triggered` | serveur → tous | nouvelle alerte |
| `alert:updated` | serveur → tous | acquittement / clôture / escalade |
| `starcommand:frame` | serveur → tous | trame et mises à jour de liaison |
| `robot:update` | serveur → tous | état QrX16 / CH2019 |
| `checklist:update` | serveur → tous | check-list recalculée |
| `robot:command` | client → serveur | `{ "robot":"qrX16", "action":"recall", "destination":"helipad" }` |
| `robot:command` | serveur → tous | commande diffusée (ack via callback) |
| `vigilance:ack` | client → serveur | confirmation de conscience |
| `room:join` | client → serveur | `{ "room":"cockpit" }` ou `"star-command"` |

Exemple de rappel robot depuis un client web :

```js
socket.emit('robot:command', { robot: 'qrX16', action: 'recall' }, (res) => console.log(res));
```

Tester sans client graphique (Node) :

```bash
cd backend
node -e "
const { io } = require('socket.io-client');
const s = io('http://localhost:4000');
s.on('connection:ready', d => console.log('ready', d));
s.on('telemetry:update', t => console.log('T°', t.environment.airTempC));
s.on('robot:command', c => console.log('CMD', c));
setTimeout(() => s.emit('robot:command', { robot: 'qrX16' }, console.log), 1500);
"
```

> `socket.io-client` n'est pas une dépendance du backend ; installez-la localement
> (`npm i -D socket.io-client`) ou utilisez la console REST/WebSocket de votre choix.

## 5. Règles métier implémentées

- **Risque thermique** (`riskEngine`) : score 0–100 → `low / moderate / high / extreme`.
  `air ≥ 45 °C && hygrométrie ≤ 15 %` ⇒ `heatstrokeRisk = true`, recommandation
  « REPORTER LE DÉPART » et escalade automatique vers Star Command.
- **Conformité paquetage** (`checklistService`) : présence, état opérationnel,
  seuil de batterie et quantités par profil (4 L sortie courte / 8 L raid 4 jours)
  ⇒ `READY` ou `BLOCKED` avec liste de `blockers`.
- **Vigilance** : `start` arme un compte à rebours (30 s par défaut) ; sans
  `confirm`, une alerte `vigilance_drop` critique est créée et une trame `sos`
  est transmise à Star Command. La confirmation clôt le cycle.
- **Liaison satellite** : latence 0,8–2,2 s, 15 % d'échec au premier essai
  (configurable), remise en file et second essai, historique complet.
- **Simulateur** : dérive graduelle des températures/hygrométrie/vents,
  biométrie, batteries robots, rapport automatique vers le QG toutes les 6
  mesures, alertes équipement sous 20 % de batterie.

## 6. Variables d'environnement

| Variable | Défaut | Rôle |
| --- | --- | --- |
| `PORT` | `4000` | Port HTTP/Socket.io |
| `MONGO_URI` | `mongodb://localhost:27017/namib_survival` | Connexion MongoDB |
| `CORS_ORIGIN` | `*` | Origine(s) autorisée(s), séparées par des virgules |
| `SIMULATOR_ENABLED` | `true` | Boucle de télémétrie automatique |
| `SIMULATOR_INTERVAL_MS` | `5000` | Période de mesure |
| `SATELLITE_FAILURE_RATE` | `0.15` | Probabilité d'échec du premier envoi |
| `SATELLITE_MIN_LATENCY_MS` / `MAX` | `800` / `2200` | Latence simulée |
| `VIGILANCE_TIMEOUT_MS` | `30000` | Délai avant escalade SOS |
