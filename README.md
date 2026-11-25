# Microservice Warehouse

**A REST microservice that assigns e-scooter fleets to the nearest warehouse with stock — using MongoDB geospatial aggregation — and generates PDF inventory reports with AI recommendations.**

[![Node.js](https://img.shields.io/badge/Node.js-20-339933?style=flat-square&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-000000?style=flat-square&logo=express&logoColor=white)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-7-47A248?style=flat-square&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Swagger](https://img.shields.io/badge/Swagger-OpenAPI-85EA2D?style=flat-square&logo=swagger&logoColor=black)](https://swagger.io/)
[![OpenAI](https://img.shields.io/badge/OpenAI-Recommendations-412991?style=flat-square&logo=openai&logoColor=white)](https://openai.com/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=flat-square&logo=docker&logoColor=white)](https://docker.com/)

## Overview

Warehouses store scooters at GeoJSON coordinates. Shops (`boutiques`) request stock. Instead of hard-coding an assignment table, the service asks MongoDB for the **nearest warehouse with available inventory** using `$geoNear` on a `2dsphere` index. When stock is low it can also call the OpenAI API to suggest redistribution, and export the resulting inventory as a PDF.

## Architecture

```mermaid
flowchart LR
    Client[REST client] --> API[Express API]
    API --> SVC[Controllers + Joi validation]
    SVC --> GEO[MongoDB $geoNear aggregation<br/>2dsphere index]
    SVC --> AI[OpenAI chat completions<br/>stock recommendations]
    SVC --> PDF[PDFKit inventory report]
    API --> DOCS[Swagger UI /api-docs]
    GEO <--> DB[(MongoDB)]
```

## Geospatial matching

From [`controllers/boutique.controller.js`](controllers/boutique.controller.js):

```js
const nearest = await Warehouse.aggregate([
  {
    $geoNear: {
      near: boutique.location,
      distanceField: 'distance',
      spherical: true,
      query: { inventory: { $gt: 0 } }
    }
  },
  { $limit: 1 }
]);
```

Both `Boutique.location` and `Warehouse.location` are stored as GeoJSON `Point` and indexed with `2dsphere`. `$geoNear` returns metres, so the API reports kilometres back to the caller (`distance / 1000`).

## API

Swagger UI: `http://localhost:3000/api-docs` (spec in [`swagger.yaml`](swagger.yaml)).

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/health` | Liveness probe |
| `POST` / `GET` | `/api/boutiques` | Create / list shops |
| `GET` / `PUT` / `DELETE` | `/api/boutiques/:id` | Read / update / delete a shop |
| `POST` | `/api/boutiques/:id/auto-associate` | Assign nearest warehouse with stock |
| `POST` | `/api/boutiques/:id/transfer-stock` | Move stock between locations |
| `GET` | `/api/boutiques/:id/ai-predict` | OpenAI-based stock recommendation |
| `GET` | `/api/boutiques/:id/emergency-stock` | Nearby shops with available scooters |
| `POST` / `GET` | `/api/warehouses` | Create / list warehouses |
| `GET` / `PUT` / `DELETE` | `/api/warehouses/:id` | Read / update / delete a warehouse |
| `GET` | `/api/reports/inventory` | PDF inventory report |

Request bodies are validated with **Joi** (`middl/validator.js`). Warehouse capacity is enforced (`inventory <= maxCapacity`).

## Quick start

```bash
npm install
cp .env.example .env          # set MONGO_URI; optionally OPENAI_API_KEY
npm run dev                   # http://localhost:3000/api-docs
```

With Docker:

```bash
docker compose up --build
curl localhost:3000/health
```

The AI endpoint works without a key (it returns a clear configuration message); all geospatial and CRUD routes work fully offline.

## Project structure

```
Microservice-Warehouse/
├── app.js                 Express app, Swagger UI, health + error handlers
├── swagger.yaml           OpenAPI specification
├── config/db.js           Mongoose connection
├── controllers/           boutique, warehouse, report logic
├── models/                GeoJSON Boutique + Warehouse schemas
├── routes/                REST routers
├── middl/validator.js     Joi validation
├── Dockerfile
└── docker-compose.yml
```

## Roadmap

- [ ] JWT auth + per-warehouse scopes
- [ ] Batch redistribution optimizer (Hungarian algorithm) instead of nearest-only
- [ ] Scheduled PDF reports by email
- [ ] Integration tests with `mongodb-memory-server`

## Contact

[Mohamed Koussay Ben Messadi](https://github.com/koussay-messaadi) · mohamedkoussay.benmessadi@esprit.tn
