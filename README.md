<div align="center">

# TravAI

### Travel. Reimagined.

**Plan smarter. Explore more. Travel better.**

An AI-powered travel platform for discovering India and planning personalized journeys.

[Live Website](https://travai-wheat.vercel.app) · [API Health](https://travai-backend.onrender.com/api/health) · [Architecture](docs/ARCHITECTURE.md)

</div>

## Overview

TravAI is a guest-first MERN application that combines destination discovery, travel journals and structured itinerary generation using Google Gemini. Visitors can explore and plan without an account; authentication is required for personal saved trips, favourites and account settings.

## Product Showcase

<div align="center">
  <img src="docs/screenshots/Screenshot%202026-12-10%20012418.png" width="100%" alt="TravAI application screenshot 1" />
</div>

<table>
<tr>
<td width="50%"><img src="docs/screenshots/Screenshot%202026-12-10%20012501.png" alt="TravAI application screenshot 2" width="100%" /></td>
<td width="50%"><img src="docs/screenshots/Screenshot%202026-12-10%20012539.png" alt="TravAI application screenshot 3" width="100%" /></td>
</tr>
<tr>
<td width="50%"><img src="docs/screenshots/Screenshot%202026-12-10%20012613.png" alt="TravAI application screenshot 4" width="100%" /></td>
<td width="50%"><img src="docs/screenshots/Screenshot%202026-12-10%20012649.png" alt="TravAI application screenshot 5" width="100%" /></td>
</tr>
</table>

## Key Features

| Feature | Description |
| --- | --- |
| Destination discovery | Search and filter Indian destinations by state, category and budget. |
| AI travel planner | Generate structured, personalized day-by-day itineraries. |
| Floating AI Copilot | Access travel assistance from public-facing pages. |
| Spotlight search | Database-backed suggestions across destinations, states and travel content. |
| Travel journal | Search articles and browse paginated results. |
| Product tour | Guided onboarding and interactive feature discovery. |
| Admin workspace | Manage destinations, articles, users and publication settings. |
| Admin demo | Explore administrative workflows with isolated sample data. |
| Personal workspace | Manage saved trips, favourites and account preferences. |
| Responsive design | Adaptive layouts and Light, Dark and System themes. |

## System Architecture

```mermaid
flowchart LR
    B[React browser client] -->|REST API and JWT| E[Express API]
    E --> C[Controllers and validation]
    C --> M[(MongoDB Atlas)]
    C --> G[Gemini REST API]
    E --> R[Rate limiting]
```

The React frontend is hosted on Vercel and the Express API on Render. MongoDB Atlas stores application data, and Gemini requests are made through the backend. Redis is not required for the current single-instance architecture.

## Technology Stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 19, Vite, JavaScript, Tailwind CSS v4, React Router, Lucide React |
| Backend | Node.js, Express 5, REST APIs |
| Database | MongoDB Atlas, Mongoose |
| AI | Google Gemini REST API |
| Security | JWT, bcrypt, RBAC, validation, CORS, rate limiting |
| Deployment | Vercel, Render |
| Media | Cloudinary when configured |

## Engineering Highlights

- Modular controllers, services and database models.
- Backend-enforced administrator permissions and account suspension checks.
- Owner-scoped personal data and saved itineraries.
- Debounced search, request cancellation and reusable pagination.
- Route-based code splitting and centralized error handling.
- Server-only AI credentials and isolated public admin demonstration.

## Getting Started

Prerequisites: Node.js 20.19+, npm, MongoDB and a Gemini API key for AI features. Use a supported Node.js version compatible with the project.

```bash
git clone https://github.com/ramu-codes/travai.git
cd travai
```

### Backend

```bash
cd backend
npm ci
```

Create `.env.local` from `.env.example` and configure the required values. Start the API:

```bash
npm run dev
```

For an isolated local development database, optionally run `npm run seed:destinations` before starting the server. See the [Admin Guide](docs/ADMIN_GUIDE.md) for administrator provisioning. Do not seed production data without reviewing the script.

### Frontend

In another terminal, from the repository root:

```bash
cd frontend
npm ci
npm run dev
```

Use the frontend `.env.example` template to configure the local API URL if necessary. Open `http://localhost:5173`. The documented default API URL is `http://localhost:3001/api`.

## Environment Variables

| Variable | Location | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | Backend | Database connection |
| `JWT_SECRET` | Backend | Session signing secret |
| `GEMINI_API_KEY` | Backend | AI provider credential |
| `GEMINI_MODEL` | Backend | Optional model selection |
| `GEMINI_TIMEOUT_MS` | Backend | Optional AI request timeout |
| `CLIENT_URL` | Backend | Allowed frontend origin(s) |
| `NODE_ENV` | Backend | Runtime environment |
| `VITE_API_URL` | Frontend | Public API base URL |
| `CLOUDINARY_*` | Backend | Optional persistent media storage |

Never commit real environment files or expose credentials through `VITE_` variables.

## Deployment

| Setting | Vercel | Render |
| --- | --- | --- |
| Branch | `main` | `main` |
| Root directory | `frontend` | `backend` |
| Build command | `npm run build` | `npm ci --omit=dev` |
| Output / start | `dist` | `npm start` |

Production configuration:

- Vercel `VITE_API_URL`: `https://travai-backend.onrender.com/api`
- Render `CLIENT_URL`: `https://travai-wheat.vercel.app`
- Render health check: `/api/health`

See the [Deployment Guide](docs/DEPLOYMENT.md) for complete instructions.

## Testing

```bash
cd frontend
npm run lint
npm run build
```

```bash
cd backend
npm run check
npm test
```

See the [Test Report](docs/TEST_REPORT.md) and [Project Status](docs/PROJECT_STATUS.md) for recorded results and outstanding verification. A successful deployment does not independently establish that every feature works.

## Documentation

<details>
<summary><b>Architecture, API and database</b></summary>

- [Architecture](docs/ARCHITECTURE.md)
- [API Reference](docs/API_REFERENCE.md)
- [Database](docs/DATABASE.md)
- [Data Flow](docs/DATA_FLOW.md)
- [Frontend](docs/FRONTEND.md)
- [Backend](docs/BACKEND.md)

</details>

<details>
<summary><b>Security, AI and product experience</b></summary>

- [Authentication](docs/AUTHENTICATION.md)
- [Security](docs/SECURITY.md)
- [AI Integration](docs/AI_INTEGRATION.md)
- [Admin Guide](docs/ADMIN_GUIDE.md)
- [Product Experience](docs/PRODUCT_EXPERIENCE.md)
- [Design System](DESIGN.md)

</details>

<details>
<summary><b>Setup, deployment and maintenance</b></summary>

- [Installation](docs/INSTALLATION.md)
- [Environment Variables](docs/ENVIRONMENT_VARIABLES.md)
- [Deployment](docs/DEPLOYMENT.md)
- [Testing](docs/TESTING.md)
- [Troubleshooting](docs/TROUBLESHOOTING.md)
- [Changelog](docs/CHANGELOG.md)

</details>

## Known Limitations

- Travel information and costs are estimates; verify AI recommendations before travel.
- Live booking, guaranteed pricing and real-time transport inventory are not supported.
- AI availability depends on provider availability and quota.
- Free hosting may introduce cold starts.
- Instance-local rate limiting requires a shared strategy for multi-instance deployments.
- Remote imagery and destination information require editorial and licence review.

## Author

**Ramu Chaurasiya**

[GitHub](https://github.com/ramu-codes) · [Portfolio](https://ram-s-portfolio-olive.vercel.app)

---

<div align="center"><b>TravAI — Travel. Reimagined.</b></div>
