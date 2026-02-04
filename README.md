# Tellus Core - Transactional Backend

Complete TypeScript boilerplate for a VoIP/telephony backend with:
- **Express.js** REST API
- **PostgreSQL** database with Knex/Objection.js ORM
- **Redis** for caching and sessions
- **RabbitMQ** for async message queue
- **Asterisk ARI** for VoIP telephony engine

## Project Structure

```
tellus-core/
├── src/
│   ├── app.ts                 # Main Express application
│   ├── config/                # Service configuration modules
│   │   ├── database.ts        # Knex/PostgreSQL setup
│   │   ├── redis.ts           # Redis client initialization
│   │   ├── amqp.ts            # RabbitMQ client initialization
│   │   └── ari.ts             # Asterisk ARI setup
│   ├── middleware/            # Express middleware
│   │   ├── logger.ts          # Winston logging
│   │   ├── errorHandler.ts    # Error handling & request logging
│   │   └── validation.ts      # Input validation with Joi
│   ├── models/                # Objection.js models
│   │   ├── User.ts            # User model
│   │   ├── Extension.ts       # Phone extension model
│   │   └── CallRecord.ts      # Call detail record (CDR) model
│   ├── routes/                # API route handlers
│   │   ├── calls.ts           # Call management API
│   │   ├── asterisk.ts        # Asterisk webhook endpoints
│   │   └── health.ts          # Health check endpoint
│   ├── services/              # Business logic services
│   │   ├── callService.ts     # Call management logic
│   │   └── asteriskService.ts # Asterisk integration logic
│   ├── utils/                 # Utility functions
│   └── database/
│       └── migrations/        # Knex database migrations
├── config/                    # Docker configuration files
│   ├── asterisk/              # Asterisk config
│   └── nginx/                 # Nginx reverse proxy config
├── docker-compose.yml         # Complete service orchestration
├── Dockerfile                 # Node.js app container
├── tsconfig.json              # TypeScript configuration
├── knexfile.ts                # Knex migration configuration
├── package.json               # Dependencies and scripts
├── .env                       # Environment variables (local)
├── .env.example               # Environment template
└── .gitignore

```

## Quick Start

### Prerequisites
- Node.js 18+
- Docker & Docker Compose
- npm

### 1. Install Dependencies

```bash
npm install
```

### 2. Set Up Environment Variables

Copy `.env.example` to `.env` and update values if needed:

```bash
cp .env.example .env
```

### 3. Build TypeScript

```bash
npm run build
```

### 4. Start Services with Docker Compose

```bash
docker-compose up --build
```

This spins up:
- **PostgreSQL** on `localhost:5432`
- **Redis** on `localhost:6379`
- **RabbitMQ** on `localhost:5672` (UI: `http://localhost:15672`)
- **Asterisk** on `localhost:8088`
- **Node.js App** on `localhost:3000`
- **Nginx** on `localhost:80`

### 5. Run Database Migrations

Inside the container:

```bash
docker exec tellus_core_app knex migrate:latest
```

Or locally (if PostgreSQL is running):

```bash
npm run migrate
```

## Available Scripts

```bash
npm run build          # Compile TypeScript to JavaScript
npm run dev            # Run with ts-node and nodemon (development)
npm start              # Run compiled JavaScript
npm test               # Run tests with Jest
npm run migrate        # Run database migrations
npm run migrate:rollback  # Rollback last migration
```

## API Endpoints

### Health Check
```http
GET /api/health
```

Returns the health status of all services (database, Redis, RabbitMQ, Asterisk).

### Calls API
```http
GET /api/calls/:callId                    # Get call details
GET /api/calls/extension/:extensionId     # Get call history for extension
POST /api/calls                           # Create new call record
```

### Asterisk Integration
```http
POST /api/asterisk/events                 # Webhook for Asterisk events
POST /api/asterisk/stasis/start           # Stasis app initialization
```

## Architecture Overview

```
┌─────────────────────┐
│   Asterisk PBX      │
│   (SIP Telephony)   │
└──────────┬──────────┘
           │ ARI (REST API)
           ▼
┌─────────────────────┐         ┌──────────────┐
│   Node.js Express   │◄────────┤  PostgreSQL  │
│   (Tellus Core)     │         │   (Calls,    │
└──────────┬──────────┘         │   Users)     │
           │                    └──────────────┘
           │
        ┌──┴──┬──────────────┬────────────────┐
        ▼     ▼              ▼                ▼
    ┌─────┐┌────────────┐┌──────────┐┌──────────────┐
    │Redis││ RabbitMQ   ││ Nginx    ││ Logs/Cache   │
    │Cache││ (Async    ││ (Proxy)  ││              │
    └─────┘│ Queues)   │└──────────┘└──────────────┘
           └────────────┘
```

## Configuration Details

### PostgreSQL (Knex/Objection.js)

Database models are defined in `src/models/` using Objection.js ORM.

**Key Models:**
- `User` - Tenant/admin users
- `Extension` - SIP extensions (phone lines)
- `CallRecord` - Call detail records (CDRs)

Relationships:
- User → Many Extensions
- Extension → Many CallRecords

### Redis

Used for:
- Session storage
- Cache layer
- Real-time event tracking
- Channel/bridge state in Asterisk

### RabbitMQ

Used for:
- Async job processing
- Event publishing
- Decoupling services

### Asterisk ARI

The Asterisk REST Interface allows the Node.js app to:
- Listen for call events (channel creation, hangup, etc.)
- Manage calls programmatically
- Create bridges between channels
- Implement custom IVR/call routing logic

## Development Mode

For hot-reload development:

```bash
npm run dev
```

This uses `ts-node` + `nodemon` to automatically restart on file changes.

## Production Deployment

1. Build the Docker image:
   ```bash
   docker build -t tellus-core:latest .
   ```

2. Run with production environment:
   ```bash
   NODE_ENV=production docker-compose -f docker-compose.yml up
   ```

3. Ensure migrations run:
   ```bash
   docker exec tellus_core_app npm run migrate
   ```

## Logging

Logs are written to:
- **Console** (development mode)
- **logs/error.log** (errors only)
- **logs/combined.log** (all logs)

Adjust log level with `LOG_LEVEL` environment variable:
- `error`, `warn`, `info`, `debug`

## Monitoring & Health Checks

Use the `/api/health` endpoint for Kubernetes liveness/readiness probes:

```bash
curl http://localhost:3000/api/health
```

Response includes latency metrics for each service.

## Troubleshooting

### PostgreSQL connection refused
- Ensure PostgreSQL is running: `docker ps | grep postgres`
- Check DB credentials in `.env` match docker-compose config

### Redis connection failed
- Verify Redis container: `docker logs tellus_redis`
- Check Redis port availability: `lsof -i :6379`

### Asterisk ARI connection failed
- Check Asterisk is running: `docker logs tellus_asterisk`
- Verify ARI credentials and port (8088 by default)

### TypeScript compilation errors
- Run `npm run build` to see detailed errors
- Check `tsconfig.json` for compiler options

## Next Steps

1. **Implement Authentication** - Add JWT or OAuth2 support
2. **Add More Routes** - Build out business logic
3. **Set Up Tests** - Configure Jest for unit/integration tests
4. **Add CI/CD** - GitHub Actions, GitLab CI, etc.
5. **Database Seeding** - Create seed scripts for test data
6. **Swagger/OpenAPI** - Document API with Swagger UI

## License

ISC
