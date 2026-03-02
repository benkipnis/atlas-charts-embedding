# MongoDB Atlas Dashboards Embedding Demo

A local web app that demonstrates **two ways** to embed MongoDB Atlas **dashboards**:

1. **Unauthenticated** – embed a dashboard using an `<iframe>` (no login; dashboard must have unauthenticated access enabled).
2. **Authenticated** – embed a dashboard using the [Charts Embedding SDK](https://www.mongodb.com/docs/charts/embed-chart-jwt-auth/) with a **Custom JWT** (you provide the JWT signing key on the page; Charts validates the token).

## Prerequisites

- **Node.js** (v16 or later)
- A **MongoDB Atlas** project with **Atlas Charts** and at least one **dashboard**
- For **authenticated** embedding: configure a **Custom JWT** provider in Charts (see below)

## Quick start

```bash
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000). Use the tabs to switch between **Unauthenticated (iframe)** and **Authenticated (SDK)**.

## 1. Unauthenticated embedding (iframe)

- In Atlas Charts, open your **dashboard** → use the dashboard **Embed** option (e.g. from the dashboard menu or Embed Dashboards).
- Open the **Unauthenticated** tab, enable **Enable unauthenticated access**, and (if needed) enable external sharing on the data source.
- Copy the **Charts Base URL** and **Dashboard ID** (you can also use the **Iframe** panel to get the exact iframe snippet).
- In this app, select the **Unauthenticated (iframe)** tab, paste Base URL and Dashboard ID, then click **Load dashboard**.

The iframe URL format is:

`{baseUrl}/embed/dashboards?id={dashboardId}&autoRefresh=true&maxDataAge=60`

See [Embed Dashboards with an iframe](https://www.mongodb.com/docs/charts/embedding-dashboards-iframe/) and [Embedded Dashboard Options (iframe)](https://www.mongodb.com/docs/charts/embedded-dashboards-options/iframe/).

## 2. Authenticated embedding (JavaScript SDK)

- In Atlas Charts, add a **Custom JSON Web Token** provider:  
  **Embedded Visualizations** → **Authentication Settings** → **Add** → Provider: **Custom JSON Web Token**, Signing Algorithm: **HS256**, Signing Key: e.g. `topsecret`.
- In the dashboard **Embed** dialog, use the **Authenticated** tab and enable **Enable authenticated access**. Copy the **Charts Base URL** and **Dashboard ID**.
- In this app, select the **Authenticated (SDK)** tab, enter Base URL, Dashboard ID, and **JWT signing key** (the same value as in Charts), then click **Load dashboard**.

You enter the signing key directly; the app uses it to obtain a token that Charts validates so the dashboard can render. (This sample exposes the key on the page for demo purposes only.)

See [Embed an Authenticated Chart using a Custom JWT Provider](https://www.mongodb.com/docs/charts/embed-chart-jwt-auth/) and [Embed Dashboards with the Embedding SDK](https://www.mongodb.com/docs/charts/dashboards-embedding-sdk/).

## Configuration

| File / endpoint | Purpose |
|-----------------|--------|
| `config.js`     | JWT `expiresIn` only. The signing key is entered on the webpage for this demo. |
| `server.js`     | Serves static files and the app; the signing key is provided directly in the UI. |

## Project structure

```
atlas-charts-embedding/
├── config.js          # JWT expiresIn (token lifetime)
├── server.js          # Express server: static files
├── package.json
├── .env.example       # Example env vars (copy to .env; .env is gitignored)
├── public/
│   ├── index.html     # Tabs: iframe vs SDK; URL, dashboard ID, JWT signing key
│   └── app.js         # Iframe URL build; SDK createDashboard and render
└── README.md
```

## Keeping secrets out of Git

Do **not** commit real signing keys, passphrases, API keys, or private URLs. The repo’s `.gitignore` is set up to exclude:

- `.env` and `.env.*` (with `.env.example` kept as a template)
- `config.local.js`, `secrets.js`, `credentials.json`
- `*.pem` (private keys)

Use `.env` for local overrides (copy from `.env.example` and fill in); never commit `.env`. The demo app currently takes the JWT signing key from the web form only, so no secrets need to live in tracked files.
