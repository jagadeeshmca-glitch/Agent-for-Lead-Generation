# AI Lead Generation Agent

Full-stack B2B lead discovery, website scraping, ICP qualification, and cold-email drafting system built with Express, PostgreSQL, `@google/genai`, and Vanilla JS.

## Setup

1. Create a PostgreSQL database named `leadgen_agent` (or configure a different name with `PG_DATABASE`).
2. From the project root, initialize the tables with `psql -U postgres -d leadgen_agent -f database/schema.sql`. Optionally load the demo data with `psql -U postgres -d leadgen_agent -f database/seed.sql`.
3. Configure `backend/.env` with `PG_HOST`, `PG_PORT`, `PG_USER`, `PG_PASSWORD`, `PG_DATABASE`, `JWT_SECRET`, and `GEMINI_API_KEY`. `PG_HOST`, `PG_PORT`, `PG_USER`, and `PG_DATABASE` default to `localhost`, `5432`, `postgres`, and `leadgen_agent`.
4. In `backend/`, run `npm install` and `npm start`. The backend serves the frontend at `http://localhost:5000`.

The Gemini API key is only used by AI features; login and registration require the PostgreSQL tables and a `JWT_SECRET`.