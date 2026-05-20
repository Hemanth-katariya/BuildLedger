# BuildLedger v2 — Construction Expense Tracker

Full-stack app to track construction expenses, manage project documents, and collaborate with your team.

## What changed in v2 (bug fixes)

| # | Issue | Fix |
|---|-------|-----|
| 1 | **N+1 query** in `GET /projects` — one aggregation per project | Single aggregation grouped by project, O(1) DB round trips |
| 2 | **Inline membership checks** copy-pasted across every route | `projectMember()` middleware reused everywhere |
| 3 | **`require()` inside handlers** — module resolution on every request | All requires moved to top of each file |
| 4 | **ReDoS vulnerability** — raw search string fed directly into `$regex` | `escapeRegex()` helper sanitizes all special chars before use |
| 5 | **Error messages leaking internals** — Mongoose/stack traces sent to client | Global `AppError` class + `globalErrorHandler` — raw messages never reach clients in production |
| 6 | **CSV injection** — `=HYPERLINK(...)` vendor names executed by Excel | `sanitizeCsvCell()` prefixes formula-starting cells with `'` |
| 7 | **`projectMember` middleware had no try/catch** — DB timeout would crash | Wrapped with `catchAsync()` which forwards all errors to the global handler |
| 8 | **No startup env validation** — missing vars silently produce `undefined` values | `validateEnv()` called before server starts; crashes with a clear message if anything is missing |
| 9 | **`localhost` hardcoded in CORS** | Origins built dynamically; localhost only allowed when `NODE_ENV !== 'production'` |
| 10 | **Documents endpoint had no pagination** — unbounded query | `page` + `limit` params added; default limit 30 |
| 11 | **No input validation** | Zod schemas for all mutating routes; invalid requests rejected with clear messages before any DB call |
| 12 | **No structured logging** | Pino + pino-http replaces `console.log`; JSON logs in production, pretty in dev |
| 13 | **API had no version prefix** | All routes now under `/api/v1/`; frontend api.js updated to match |
| 14 | **No tests** | 30+ Jest + Supertest tests covering auth, projects, expenses, vendors, middleware, security edge cases |

---

## Tech Stack
- **Frontend**: React 18 + Vite → **Vercel**
- **Backend**: Node.js 20 + Express → **Render**
- **Database**: MongoDB Atlas (free M0 tier)
- **File storage**: Cloudinary (free tier)
- **Logging**: Pino (structured JSON)
- **Validation**: Zod
- **Tests**: Jest + Supertest + mongodb-memory-server

---

## Deploy in 4 steps

### 1. MongoDB Atlas (free)
1. https://mongodb.com/atlas → create free account → new **M0** cluster
2. Database Access → Add user with password
3. Network Access → Allow `0.0.0.0/0`
4. Connect → Drivers → copy connection string, replace `<password>`

### 2. Cloudinary (free)
1. https://cloudinary.com → create account
2. Dashboard → copy **Cloud name**, **API Key**, **API Secret**

### 3. Backend → Render
1. Push the repo to GitHub
2. Render → New Web Service → connect repo
3. Root directory: `backend`
4. Build command: `npm install`
5. Start command: `node server.js`
6. Add environment variables (all from `backend/.env.example`):

```
MONGODB_URI=<atlas connection string>
JWT_SECRET=<run: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))">
CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...
NODE_ENV=production
CLIENT_URL=https://your-vercel-app.vercel.app
```

7. Deploy → note the URL, e.g. `https://buildledger-api.onrender.com`

### 4. Frontend → Vercel
1. Vercel → New Project → import repo
2. Root directory: `frontend`
3. Framework: **Vite**
4. Environment variable:
```
VITE_API_URL=https://buildledger-api.onrender.com
```
5. Deploy

### 5. Final step
Go back to Render → update `CLIENT_URL` to your actual Vercel URL → redeploy backend.

---

## Local Development

```bash
# Backend
cd backend
cp .env.example .env
# Fill in your .env
npm install
npm run dev        # http://localhost:5000

# Frontend (new terminal)
cd frontend
echo "VITE_API_URL=" > .env    # empty = uses Vite proxy to :5000
npm install
npm run dev        # http://localhost:5173

# Run tests
cd backend
npm test
npm run test:coverage
```

---

## Project structure

```
construction-tracker/
├── backend/
│   ├── middleware/
│   │   ├── auth.js           # JWT protect + projectMember role guard
│   │   └── errorHandler.js   # AppError class, catchAsync, globalErrorHandler
│   ├── models/               # Mongoose schemas (User, Project, Expense, Document)
│   ├── routes/               # auth, projects, expenses, documents, vendors
│   ├── tests/                # Jest + Supertest (30+ tests)
│   ├── utils/
│   │   ├── cloudinary.js     # Multer + Cloudinary storage
│   │   ├── logger.js         # Pino structured logger
│   │   └── validateEnv.js    # Startup env validation
│   ├── validators/
│   │   └── index.js          # Zod schemas + validate() middleware
│   └── server.js             # Entry point
└── frontend/
    └── src/
        ├── context/          # AuthContext, ProjectContext
        ├── components/
        │   ├── ui/           # Btn, Input, Modal, Badge, Card, Spinner...
        │   └── layout/       # Sidebar
        ├── pages/            # One file per route (9 pages)
        └── utils/
            ├── api.js        # Versioned axios methods (authApi, projectsApi, etc.)
            └── helpers.js    # formatCurrency, formatDate, CATEGORIES...
```

---

## Notes
- **Render free tier** sleeps after 15 min idle — first wake takes ~30s. Upgrade to Starter ($7/mo) for always-on.
- **MongoDB Atlas M0** is free forever, 512MB storage.
- **Cloudinary free** gives 25GB storage + 25GB bandwidth/month.
- Generate `JWT_SECRET` properly: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
