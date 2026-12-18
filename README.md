# AI Lead Generation Agent

Full-stack B2B lead discovery, website scraping, ICP qualification, and cold-email drafting system built with Express, PostgreSQL, `@google/genai`, and Vanilla JS.

## Setup

1. Create a PostgreSQL database named `leadgen_agent` (or configure a different name with `PG_DATABASE`).
2. From the project root, initialize the tables with `psql -U postgres -d leadgen_agent -f database/schema.sql`. Optionally load the demo data with `psql -U postgres -d leadgen_agent -f database/seed.sql`.
3. Configure `backend/.env` with `PG_HOST`, `PG_PORT`, `PG_USER`, `PG_PASSWORD`, `PG_DATABASE`, `JWT_SECRET`, and `GEMINI_API_KEY`. `PG_HOST`, `PG_PORT`, `PG_USER`, and `PG_DATABASE` default to `localhost`, `5432`, `postgres`, and `leadgen_agent`.
4. In `backend/`, run `npm install` and `npm start`. The backend serves the frontend at `http://localhost:5000`.

To access the app from another device on the same network, open `http://<server-LAN-IP>:5000` on that device (for example, `http://192.168.1.25:5000`). Allow inbound connections to port `5000` in the server's firewall if prompted. The frontend calls the API on the same host, so do not use `localhost` on the other device.

The Gemini API key is only used by AI features; login and registration require the PostgreSQL tables and a `JWT_SECRET`.