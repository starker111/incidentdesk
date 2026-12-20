# IncidentDesk client

The client is the React 19 interface built with Vite 8 and Tailwind CSS 4. Phase 1 currently provides the IncidentDesk landing page; it does not yet include login, incident workflows, or API data fetching.

## Install and run

From this directory:

```powershell
npm ci
npm run dev
```

Open the local URL printed by Vite. The API's default CORS origin is `http://localhost:5173`; configure the server's `FRONTEND_ORIGIN` if Vite uses another origin.

## Checks

```powershell
npm run lint
npm run build
```

## Structure

- `src/main.jsx` mounts the React application.
- `src/App.jsx` contains the current landing page.
- `src/index.css` loads Tailwind and the global base styles.
- `vite.config.js` configures the React and Tailwind plugins.

The backend is a separate npm package in `../server`.
