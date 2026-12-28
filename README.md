# Touchdown — Suivi de vol

Application web mobile-first de suivi de vol et de calcul d'heure de départ idéale vers l'aéroport. Elle est configurée par défaut pour Lomé (LFW), tout en permettant de suivre des vols vers des aéroports internationaux.

## Fonctionnalités

- **Décision de départ en temps réel** : calcul automatique de l'heure de départ conseillée (`ETA - durée du trajet - marge de sécurité`) avec gestion des vols tardifs après minuit et des fuseaux horaires des aéroports.
- **Conçue pour le Togo** : Lomé–Tokoin (LFW) est l'aéroport par défaut. Aucun vol fictif n'est préchargé; seules les recherches en direct et les vols ajoutés par l'utilisateur s'affichent.
- **Utilisable à l'international** : code IATA d'arrivée configurable, recherche de vols par numéro ou par aéroport, et saisie manuelle de vols vers n'importe quel aéroport.
- **Trajet ajustable** : temps de trajet par défaut configurable, choix entre voiture, taxi, transport public ou zémidjan, et ajustement individuel par vol.
- **Identité Touchdown** : écran d'accueil de première visite et icône dédiée dans l'onglet du navigateur.
- **Suivi détaillé du vol actif** : ETA estimé vs heure prévue, progression du vol, terminal, porte et tapis bagages.
- **Recherche et ajout de vols** : recherche par numéro de vol ou code IATA d'arrivée, saisie manuelle d'un vol et connexion optionnelle à l'API **AviationStack**. La disponibilité des vols en direct dépend de la couverture AviationStack et de la clé API.
- **Alertes et réglages** : gestion des règles de rappel, fil d'activité, thème clair/sombre et horloge réelle ou simulée.
- **Bot Telegram** : recherche de vols en direct, calcul du départ conseillé, suivi par utilisateur et rappel automatique avant le départ.

## Stack technique

- **Frontend** : TypeScript, React 19, Tailwind CSS v4, Vite
- **Backend** : Node.js, Express (`server.ts`) pour le relais sécurisé vers AviationStack

## Installation locale

### 1. Installer les dépendances

```bash
npm install
```

### 2. Configurer les variables d'environnement

Copiez `.env.example` vers `.env` et ajoutez votre clé API AviationStack :

```bash
cp .env.example .env
```

Dans `.env` :

```env
AVIATIONSTACK_API_KEY="votre_cle_aviationstack"
```

> Sans clé `AVIATIONSTACK_API_KEY`, l'application reste entièrement utilisable avec des données de vol simulées synchronisées sur votre heure locale.

### 3. Lancer en développement

```bash
npm run dev
```

L'application démarre sur `http://localhost:3000`.

### 4. Compiler et lancer en production

```bash
npm run build
npm start
```

## Bot Telegram (Vercel + Neon)

Le bot Telegram est un compagnon de l'application web. Il utilise un webhook Vercel, Neon Serverless Postgres pour les préférences et suivis, AviationStack pour les vols, et GitHub Actions pour vérifier les rappels toutes les cinq minutes.

### Mise en service

1. Crée un bot avec [@BotFather](https://t.me/BotFather) et garde son token privé. Si un token ou une clé API a été partagé dans une capture, révoque-le avant de continuer.
2. Crée une base Neon et exécute [`db/telegram.sql`](./db/telegram.sql) dans le SQL Editor de Neon.
3. Déploie le projet sur Vercel et configure ces variables d'environnement pour Production :
   - `AVIATIONSTACK_API_KEY` : clé AviationStack valide.
   - `DATABASE_URL` : chaîne de connexion Neon (URL pooled recommandée).
   - `TELEGRAM_BOT_TOKEN` : token fourni par BotFather.
   - `TELEGRAM_WEBHOOK_SECRET` : secret aléatoire composé de lettres, chiffres, `_` ou `-`.
   - `TELEGRAM_APP_URL` : URL HTTPS stable de l'application en production.
   - `TELEGRAM_CRON_SECRET` : secret aléatoire pour protéger le déclencheur des rappels.
   - Génère deux secrets différents dans PowerShell avec `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` et ne les partage pas.
4. Configure les mêmes variables `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET` et `TELEGRAM_APP_URL` dans ton `.env` local, puis enregistre le webhook vers le déploiement public :

   ```bash
   npm run telegram:set-webhook
   ```

5. Dans les paramètres GitHub du dépôt, ajoute le **secret Actions** `TELEGRAM_CRON_SECRET` avec la même valeur que dans Vercel.

   Dans **Actions variables**, ajoute `TELEGRAM_REMINDERS_URL` avec `https://<ton-domaine-vercel>/api/telegram/reminders`.

   Le workflow [`telegram-reminders.yml`](./.github/workflows/telegram-reminders.yml) doit être présent sur la branche par défaut. GitHub Actions déclenche les vérifications toutes les cinq minutes; leur exécution peut être retardée par GitHub.
6. Ouvre le bot dans Telegram et envoie `/start`.

### Commandes

- `/vol AF123` : recherche un vol et calcule l'heure de départ conseillée.
- `/heure AF123` : recalcule cette heure à la demande.
- `/suivre AF123` : suit le vol et envoie un rappel quand l'heure conseillée approche.
- `/mesvols` : affiche les vols suivis.
- `/arreter AF123` : arrête le suivi.
- `/trajet 35 15` : règle le trajet en minutes et la marge (10, 15 ou 30 minutes).

Un utilisateur peut suivre jusqu'à trois vols simultanément. Les vérifications sont espacées selon l'heure de départ estimée afin de limiter les appels AviationStack. Les notifications dépendent de la disponibilité de l'API, des quotas du forfait et de l'exécution ponctuelle de GitHub Actions; le bot ne remplace pas les informations officielles de la compagnie ou de l'aéroport.

## Structure du projet

```text
├── server.ts                  # Serveur Express & proxy /api/flights/search (AviationStack)
├── api/telegram/               # Webhook Telegram et point de contrôle des rappels
├── db/telegram.sql             # Schéma Neon pour utilisateurs et vols suivis
├── src/
│   ├── App.tsx                # État principal, persistance localStorage & navigation
│   ├── components/            # Composants UI (Suivi, Recherche, Alertes, Réglages)
│   ├── data/flights.ts        # Jeux de vols, alertes et paramètres par défaut
│   ├── services/flightApi.ts  # Client API vers le serveur Express
│   ├── types/flight.ts        # Types TypeScript
│   └── utils/timing.ts        # Calculs d'horaires et passage de minuit
├── .env.example               # Modèle des variables d'environnement
└── package.json
```
