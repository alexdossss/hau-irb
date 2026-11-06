# HAU-IRB

A web-based ethics review, approval, and protocol handling system for the Holy Angel University Institutional Review Board.

The development plan is in [docs/SPRINT_ROADMAP.md](docs/SPRINT_ROADMAP.md).

## Tech stack

- React, TypeScript, and Vite
- Tailwind CSS, with shadcn/ui for selected components
- React Router and Iconify
- Supabase: PostgreSQL, Auth, Storage, and Edge Functions
- ESLint

## Getting started

1. Install the dependencies:

   ```bash
   npm install
   ```

2. Create a `.env.local` file in the project root:

   ```
   VITE_SUPABASE_URL=your-project-url
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```

   Never commit this file, and never put a service role key in the frontend.

3. Start the development server:

   ```bash
   npm run dev
   ```

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Run the TypeScript check and create a production build |
| `npm run lint` | Run ESLint |
| `npm run preview` | Preview the production build |

## Project structure

| Path | Purpose |
|---|---|
| `src/auth/` | Authentication provider, hook, and route guard |
| `src/components/` | Shared components, including shadcn/ui components |
| `src/dashboard/` | Dashboard shell, navigation, and role-specific pages |
| `src/lib/` | Supabase client, database types, and role and department definitions |
| `src/pages/` | Public pages: landing, sign in, sign up, and password reset |
| `src/router/` | Application routes |
| `supabase/migrations/` | Version-controlled database migrations |
| `docs/` | Project documentation |

## Backend

The application uses the API that Supabase generates from the database. Permissions and business rules belong in Supabase, not in React: row-level security policies, database functions, triggers, and Edge Functions.

Edge Function code is deployed in Supabase and is not stored in this repository.
