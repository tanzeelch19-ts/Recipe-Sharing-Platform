# RecipeHub

A recipe sharing platform built with React, Vite and Tailwind CSS.

## Features

- Recipe create, edit, draft, publish, fork, duplicate and delete
- Ingredient finder with pantry matching, match percentage, missing items and substitutes
- Nutrition calculator with calories, macros, fiber, sugar and Daily Value percentages
- Weekly meal planner with recurring rules, daily view, copy last week and shopping list (PDF and text)
- Ratings, reviews and public or private collections
- Login, profile management, dark mode and an admin dashboard
- Command palette (Ctrl + K), responsive layout and print-friendly recipe pages

## Tech stack

- React 19, React Router, Vite
- Tailwind CSS 4
- Lucide React icons
- Data is stored in the browser (localStorage)

## Run locally

```bash
npm install
npm run dev
```

## Demo admin

- Email: admin@recipehub.dev
- Password: admin123

## Notes

This is a frontend-only demo. Authentication and data live in the browser, so a real multi-user version needs a backend such as Express with MongoDB.
