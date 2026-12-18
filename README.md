# Personal Trading Journey System

A production-ready, single-user Trading Journal, Strategy Playbook, Encrypted Personal Vault, Supabase Storage Media Manager (1 GB free tier), and dynamic single-page Public Portfolio built with Next.js 15 (App Router), TypeScript, Tailwind CSS v4, shadcn/ui, and Supabase.

## Tech Stack
- **Framework**: Next.js 15 (App Router) + React 19 + TypeScript
- **Styling**: Tailwind CSS v4 + shadcn/ui + next-themes
- **Database, Auth & Storage**: Supabase (PostgreSQL + RLS + Email/Password Auth + 1 GB Free Storage)
- **Forms & Validation**: React Hook Form + Zod
- **State**: Server Components + Zustand (minimal UI state)
- **PDF Export**: Client-side lazy-loaded `@react-pdf/renderer`
- **Encryption**: AES-256-GCM (Web Crypto API, server-only key)

## Setup Guide

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local` and fill in your credentials:
```bash
cp .env.example .env.local
```
Generate a 32-byte hex key for the Personal Vault:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 3. Apply Supabase Database & Storage Migrations
Run the SQL files in order inside the Supabase SQL Editor:
1. `supabase/migrations/001_initial_schema.sql`
2. `supabase/migrations/002_rls_and_public_rpcs.sql`
3. `supabase/migrations/003_supabase_storage_bucket.sql` (creates the `trading-media` bucket + Storage RLS policies)
4. (Optional) Create your single user in **Supabase Auth -> Users**, disable public sign-ups in **Auth -> Providers -> Email**, and run `supabase/seed.sql` (replacing `YOUR_USER_UUID`).

### 4. Run Locally
```bash
npm run dev
```
- Public Portfolio: `http://localhost:3000`
- Private Dashboard: `http://localhost:3000/dashboard` (redirects to `/auth/login` when unauthenticated)
