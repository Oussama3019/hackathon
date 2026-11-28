# Frontend

React and TypeScript single-page app built with Vite. It provides the GlobalStudent interface for student journeys, handovers, profiles, quests, school discovery, and community resources.

## Requirements

- Node.js 20 or newer.
- npm.

## Install and run

From the repository root, run:

```powershell
cd frontend
npm install
npm run dev
```

Open the local URL shown by Vite, usually http://localhost:5173. For API-backed features, start the backend too. Vite forwards `/api` requests to `http://127.0.0.1:8000` by default. See the [backend guide](../backend/README.md).

## Available commands

```powershell
npm run dev       # Start the development server
npm run build     # Type-check and create a production build in dist/
npm run preview   # Preview the production build locally
```

## Code map

- `src/pages/` contains page-level views.
- `src/components/` contains shared interface components.
- `src/api/` and `src/lib/` contain the API client and application helpers.
- `src/config.ts` contains the app name and tagline.

The demo content and student accounts are fictional.
