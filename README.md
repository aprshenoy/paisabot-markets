# paisabot-markets

Live markets dashboard for [markets.paisabot.com](https://markets.paisabot.com).

Node.js / Express — serves live Indian + global market data (NIFTY, SENSEX, commodities, global indices).

## Deploy

Push to `main` → GitHub Actions builds and deploys to Hostinger automatically.

## Local dev

```bash
npm install
node server.js       # http://localhost:3000
```

## API

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/data` | GET | All indices, constituents, gainers, losers, ticker |
| `/api/update` | POST | Bulk update data (requires `x-api-key` header) |
| `/health` | GET | Health check |

## GitHub Secrets required

| Secret | Description |
|--------|-------------|
| `HOSTINGER_API_TOKEN` | Hostinger API token for deployment |
