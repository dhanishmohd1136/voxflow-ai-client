# VoxFlow AI — Client instructions

Inherit repository AGENTS.md. Scope: `client/` only unless a coordinated API change is requested.

## Beginner-to-Intermediate Readable Coding Standards

- Write code for a reader who knows language fundamentals, basic object-oriented programming, exceptions, type hints, SQL joins, and the project's framework basics.
- Use descriptive names, small functions, explicit conditionals and ordinary loops when they make the flow easier to read. Introduce abstractions only when they solve a concrete problem.
- Write meaningful Google-style docstrings for application-defined Python functions, methods and classes. Explain purpose, inputs, results and relevant exceptions. Add JSDoc to important TypeScript functions and components.
- Put helpful comments beside important decisions. Explain necessary advanced concepts, especially where they enforce security or correctness.
- Preserve existing behavior, contracts and security controls during readability changes.
- In the change report, list new and modified functions and explain what each important function does.
- Use plain props and state where practical. Explain server/client boundaries and why authentication and private API calls stay server-side.

## Stack and structure
Use Next.js, React and TypeScript; follow installed package versions and existing router/style conventions. If starting fresh, prefer App Router and a simple responsive component system. Proposed structure: `src/app/`, `src/components/`, `src/features/`, `src/lib/api/`, `src/hooks/`, `src/types/`. Do not add a state library or UI framework without a concrete need.

## Features
- Public tenant storefront: product catalog, product details, guest chat and order confirmation/status.
- Clerk-protected staff dashboard: tenant setup, AI employee configuration, workflow toggles, knowledge upload/status, products/inventory, orders, conversations and escalation tickets.
- Chat widget: message history, loading/error/retry states, clarification, structured order quote, explicit confirmation and escalation status. Render server results, not guessed stock, prices or order success.
- Voice is a later adapter; request microphone permission only when needed and provide text fallback.

## Authentication and API
Use Clerk SDK for staff identity and obtain tokens through supported SDK methods. Send staff credentials to FastAPI as required by the agreed contract. Guest sessions use server-issued opaque tokens; use secure HttpOnly cookies with CSRF protection for cookie-authenticated writes. Do not put credentials in URLs or persistent browser storage unnecessarily. Never use Clerk staff auth for guests.
Use a centralized typed API client; handle 401/403/404/409/422/429 and network failures. Proposed API prefix `/api/v1`: tenants, ai-employees, knowledge, guest-sessions, chat, products, orders, conversations, escalations. Confirm exact contracts against server OpenAPI before implementation. Do not access Supabase service credentials, Tigris private objects or OpenAI directly from the browser. Frontend route guards are UX only; backend authorization is mandatory.

## UI rules
Use semantic HTML, keyboard-accessible controls, labels, visible focus and responsive layouts. Escape model/document content; do not render unsanitized HTML. Keep PII out of logs. Show clear empty, loading and error states. Disable duplicate submissions while pending, but rely on server idempotency. Display quote items, quantity, currency, total and delivery details before confirmation. Any changed quote requires fresh confirmation. Never automatically confirm an order. Do not expose internal prompts, tool arguments, traces or raw exceptions.

## Verification
Use pnpm and the repository scripts. Run lint, typecheck, tests and production build when available. Test staff/guest separation, tenant switching, chat errors, confirmation, duplicate clicks, order status and handoff. Mock API responses for component tests; use local integration for critical flows. Document any checks not run. Do not add fake production success responses.

## Frontend skill guidance

- Apply `frontend-development` to changes in App Router, client types, API integration or staff and guest UX. The frontend specialist owns `client/` application files within the assignment. Coordinate server contracts, infrastructure workflows and shared docs with their owners before editing outside the assigned scope.
- For `security-review`, trace the browser boundary for Clerk credentials, guest cookies and CSRF, sensitive rendering and confirmation. Flag missing server enforcement to the backend or security owner.
- For `code-verification`, use the pinned pnpm toolchain and relevant lint, typecheck and build scripts. Verify the affected browser journey and report mock or live coverage. For `docs-sync`, verify changed client types against the agreed shared API contract and update affected local setup or behavior guidance.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
