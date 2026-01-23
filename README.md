# Settings Management System

Full-stack application for storing and managing JSON setting objects.

## Quick Start

```bash
docker compose up --build
```

Open **http://localhost:3000**

## Tech Stack

- **Frontend**: React, TypeScript, Tailwind CSS
- **Backend**: FastAPI, SQLite
- **Deployment**: Docker Compose with Nginx

## API Reference

| Method | Endpoint | Description | Response |
|--------|----------|-------------|----------|
| POST | `/api/settings` | Create new settings | 201 |
| GET | `/api/settings` | List all (paginated) | 200 |
| GET | `/api/settings/{uid}` | Get by ID | 200 / 404 |
| PUT | `/api/settings/{uid}` | Replace entirely | 200 / 404 |
| DELETE | `/api/settings/{uid}` | Delete | 204 |

**Pagination**: `GET /api/settings?page=1&page_size=10`

## Project Structure

```
├── backend/
│   ├── main.py              # FastAPI application and endpoints
│   ├── test_api.py          # Pytest test suite (50 tests)
│   ├── requirements.txt     # Python dependencies
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── App.tsx          # Main React component
│   │   ├── components/
│   │   │   ├── JsonEditor.tsx    # JSON input with validation
│   │   │   ├── SettingsCard.tsx  # Display/edit single setting
│   │   │   ├── CreateModal.tsx   # Modal for new settings
│   │   │   └── Pagination.tsx    # Page navigation
│   │   ├── hooks/
│   │   │   └── useSettings.ts    # API calls hook
│   │   └── types/
│   │       └── index.ts          # TypeScript interfaces
│   ├── nginx.conf           # Proxies /api to backend
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   └── Dockerfile
└── docker-compose.yml       # Deploytment
```
## Running Tests

### Backend
```bash
cd backend
pip install -r requirements.txt
pytest test_api.py -v
```

### Frontend
```bash
cd frontend
npm install
npm test
