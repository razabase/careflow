# Web application

The CareFlow web workspace is a Next.js 15 / React 19 application. Phase 5 delivers a responsive, accessible clinic dashboard shell with a design-system foundation, query provider, UI state store, and motion-safe interface transitions.

## Local setup

Use Node.js 20.9 or newer, install dependencies, then run:

```sh
npm run dev
```

Open `/dashboard`. Production validation uses:

```sh
npm run typecheck
npm run build
```

Feature ownership follows backend domain boundaries. Client state is limited to UI state with Zustand; server state is managed through typed TanStack Query hooks as each authenticated API feature is introduced.
