# VoxFlow AI frontend

This independent repository contains the Next.js and TypeScript foundation for the storefront, guest chat and staff dashboard. The primary branch is `main`.

The FastAPI API and Celery worker live in the [VoxFlow AI backend repository](https://github.com/dhanishmohd1136/vox-flow-server.git), also on `main`. In the shared local workspace, this checkout is `client/`, the backend is `server/`, and the API contracts and project decisions are in the parent `docs/` directory. Codex specialist configurations are in the parent `.codex/` directory.

Frontend commits and CI/CD belong to this repository. The CI/CD pipeline is planned.

## Local development

Run the frontend from `client/`. The nested `client/clerk-nextjs/` folder is a separate starter and has no `/sign-in` route. If the Next.js starter page appears on port 3000, stop its dev server and start VoxFlow from `client/`.

Use Node.js 22 or newer and the pnpm version pinned in `package.json`.

```sh
pnpm install --frozen-lockfile
pnpm dev --hostname localhost
```

From the parent VoxFlow workspace, `npm --prefix client run dev -- --hostname localhost --port 3000` runs the same frontend script with the dependencies already installed by pnpm.

Use the existing Clerk development application's `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` in the ignored local environment. Keep the secret server-side. The Clerk development instance controls which authentication methods appear. VoxFlow requires Google and email verification codes for staff, with other sign-in methods disabled.

Open `http://localhost:3000` and use that hostname throughout the auth flow. The home page is public. Staff can sign in or sign up at `/sign-in` and `/sign-up`. `/dashboard` and its descendants, `/workspaces`, and `/onboarding` require a Clerk session. The signed-in account menu provides profile management and sign-out. Tenant membership and roles are managed in PostgreSQL.

```sh
pnpm lint
pnpm typecheck
pnpm build
pnpm start --hostname localhost
```

Use a browser for Clerk development sign-in. The development handshake returned 403 to Python's default HTTP User-Agent. A browser-style, cookie-aware HTTP check followed the handshake successfully. A production preview bound to `127.0.0.1` produced a Next.js proxy socket reset while forwarding to `localhost`. Binding and visiting `localhost` resolved it in the tested preview.

## Business onboarding

Use the local FastAPI server with migrations through 14. The frontend reads `VOXFLOW_API_URL` on the server and defaults to `http://127.0.0.1:8000`. After signing in, open `/dashboard`. Accounts with zero active memberships go to `/onboarding`. Accounts with one membership open `/dashboard/<tenant-id>`. Accounts with several memberships choose from `/workspaces`. The tenant dashboard verifies access with FastAPI on navigation and refresh.

The onboarding form sends the name and slug through a Next.js Server Action. FastAPI verifies the Clerk token and creates the workspace. After a confirmed response, the browser opens the dashboard for the created workspace. The workspace picker also links to the same form to create another business. If account setup, membership retrieval, or creation fails, the UI shows a recovery message.

For the integration flow, implementation walkthrough and manual browser checks, see the shared workspace's `docs/implementation/PHASE_3_5_4_WORKSPACE_SELECTION.md`.
