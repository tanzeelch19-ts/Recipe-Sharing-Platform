# RecipeHub

A full-stack recipe platform. Create, fork and save recipes, find what you can cook with your pantry, track nutrition, plan your week and export a shopping list.

**Live demo:** https://recipe-sharing-platform-45oq.vercel.app

## Features

- Recipes with ingredients (quantity and unit) and step-by-step instructions
- Ingredient finder: match percentage, missing ingredients and substitutes
- Nutrition calculator: per ingredient and per recipe, with Daily Value percentages
- Save, fork and duplicate recipes, with a fork diff view
- Print-friendly recipe pages
- Weekly meal planner: recurring rules, daily view, copy last week, shopping list (PDF and text)
- Ratings, reviews and public or private collections (stored on the server)
- Accounts with bcrypt passwords and an HTTP-only JWT cookie, profile page, admin dashboard
- Server-side search (MongoDB text index), filters, sorting and pagination

## Tech stack

- **Frontend:** React 19, Vite, React Router, Tailwind CSS 4, Lucide icons
- **Backend:** Node.js, Express, Mongoose, MongoDB Atlas, Zod, JWT, bcrypt
- **Deployment:** Vercel (the frontend, and the API as a serverless function)

## Project structure

```text
.
├── src/ React frontend (pages, components, contexts)
├── api/ Vercel serverless entry (wraps the Express app)
├── server/
│ ├── src/ Express app: routes, models, middleware
│ ├── scripts/ Seed script (development only)
│ └── tests/ Node test runner tests
├── public/images/ Recipe photos
└── vercel.json Routing: /api to the function, everything else to the React app


## Run locally

**1. Backend**

```powershell
cd server
npm install
```

Create `server/.env`:

```text
PORT=5000
MONGODB_URI=mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/recipehub?retryWrites=true&w=majority
JWT_SECRET=a-long-random-string
CLIENT_URL=http://localhost:5173
NODE_ENV=development
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=a-strong-password
```
```powershell
npm run seed    # creates the admin and 30 sample recipes (development only)
npm run dev     # API on http://localhost:5000
```

**2. Frontend**

```powershell
cd ..
npm install
npm run dev     # http://localhost:5173 (requests to /api are proxied to port 5000)
```

## Environment variables

| Name | Where | Purpose |
|---|---|---|
| `MONGODB_URI` | server, Vercel | MongoDB Atlas connection string |
| `JWT_SECRET` | server, Vercel | Signs the login token. Use a long random value |
| `CLIENT_URL` | server, Vercel | Frontend origin for CORS |
| `NODE_ENV` | server, Vercel | `production` disables the seed script |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | server (seed only) | Credentials for the first admin account |

## Tests

```powershell
cd server
npm test
```

The tests cover recipe response shaping and draft visibility rules (guest, user and admin). They do not need a database. API flows (collections, pagination, account changes) were checked manually.

## Deployment (Vercel)

1. Import the GitHub repository in Vercel. The Vite preset builds the frontend into `dist`.
2. Add the environment variables above for the Production environment.
3. In MongoDB Atlas, allow access from `0.0.0.0/0` (Vercel's IP addresses change).
4. Deploy. `api/[...path].js` runs the Express app as a function, and `vercel.json` routes `/api/*` to it.

## Requirements coverage

The original brief asked for Django. This project implements the same features with a React and Node.js stack:

| Requirement | Where |
|---|---|
| Recipe creation with ingredients and steps | `/new`, edit page |
| Ingredient-based search | `/search`, `POST /api/recipes/match` |
| Nutrition calculator | `/nutrition` |
| Save and fork | Save, Fork, fork diff |
| Print-friendly view | Print styles and `print:` classes |
| Weekly meal planner and shopping list export | `/planner`, PDF and text export |
| Complex queries | MongoDB aggregation pipelines |
| Full-text search | MongoDB text index |
| Through model with quantity | Recipe ingredients (`name`, `quantity`, `unit`) |
| Ingredient autocomplete | `IngredientAutocomplete` component |

## Notes

- Sample recipe photos come from Wikipedia and Wikimedia Commons. Check their licences before reuse.
- This is a portfolio project. It has no email verification or password reset.
