# Python Script Runner API

**Category**: API Server

A secure REST API server for executing Python scripts remotely with authentication, rate limiting, and AI-powered output analysis.

## Features (Planned)
- Execute Python scripts via REST API
- Script sandboxing and security
- Rate limiting per API key
- AI-powered output analysis and error explanations
- Webhook notifications on completion
- Queue management for long-running scripts
- Script argument validation

## Tech Stack
- Node.js + Fastify/Express
- Cloudflare Workers for edge deployment
- AI Gateway for rate limiting
- Workers AI for error analysis
- Docker for script isolation

## Getting Started

```bash
npm install
npm run dev
```

## API Endpoints

```
POST /api/run/:scriptName     # Execute a script
GET  /api/scripts             # List available scripts
GET  /api/status/:jobId       # Check job status
GET  /api/output/:jobId       # Get job output
```

## Project Structure

```
PSRA/
├── src/
│   ├── routes/         # API routes
│   ├── middleware/     # Auth, rate limiting
│   └── services/       # Script execution
├── scripts/            # Python scripts
├── config/
└── package.json
```

## License

MIT
