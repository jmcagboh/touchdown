# Touchdown — Suivi de vol

Application web mobile-first de suivi de vol et de calcul d'heure de départ idéale vers l'aéroport. Elle est configurée par défaut pour Lomé (LFW), tout en permettant de suivre des vols vers des aéroports internationaux.

## Fonctionnalités

- **Décision de départ en temps réel** : calcul automatique de l'heure de départ conseillée (`ETA - durée du trajet - marge de sécurité`) avec gestion des vols tardifs après minuit et des fuseaux horaires des aéroports.
- **Conçue pour le Togo** : Lomé–Tokoin (LFW) est l'aéroport par défaut, avec des exemples de vols simulés en Afrique de l'Ouest.
- **Utilisable à l'international** : code IATA d'arrivée configurable, recherche de vols par numéro ou par aéroport, et saisie manuelle de vols vers n'importe quel aéroport.
- **Trajet ajustable** : temps de trajet par défaut configurable, choix entre voiture, taxi, transport public ou zémidjan, et ajustement individuel par vol.
- **Identité Touchdown** : écran d'accueil de première visite et icône dédiée dans l'onglet du navigateur.
- **Suivi détaillé du vol actif** : ETA estimé vs heure prévue, progression du vol, terminal, porte et tapis bagages.
- **Recherche et ajout de vols** : recherche par numéro de vol ou code IATA d'arrivée, saisie manuelle d'un vol et connexion optionnelle à l'API **AviationStack**. La disponibilité des vols en direct dépend de la couverture AviationStack et de la clé API.
- **Alertes et réglages** : gestion des règles de rappel, fil d'activité, thème clair/sombre et horloge réelle ou simulée.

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

## Structure du projet

```text
├── server.ts                  # Serveur Express & proxy /api/flights/search (AviationStack)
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
