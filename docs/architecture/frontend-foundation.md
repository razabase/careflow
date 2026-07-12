# Phase 5: Frontend Foundation

## Delivered interface

The web application provides a premium clinical-workspace shell at `/dashboard`:

- A responsive sidebar that becomes an accessible mobile dialog.
- A focused workspace header with navigation, notifications, and account affordances.
- A calm, high-contrast operational dashboard for appointments, check-ins, queue state, collections, and clinician focus time.
- Keyboard-visible focus states, semantic navigation, labelled controls, and status color paired with plain text.
- Small, purposeful entrance transitions using Framer Motion; critical interaction does not depend on animation.

## Frontend architecture

| Concern | Location | Rule |
|---|---|---|
| Route composition | `src/app` | Routes compose features and own layouts/loading/error boundaries only. |
| Feature UI and feature queries | `src/features` | Domain-oriented feature boundary; no cross-feature state imports. |
| Reusable primitives | `src/components/ui` | Accessible shadcn-compatible composition primitives. |
| App shell | `src/components` | Navigation and providers shared across authenticated workspace routes. |
| Browser-only UI state | `src/stores` | Zustand only for ephemeral state such as mobile navigation. |
| Typed server data | `src/lib` and feature queries | TanStack Query owns remote state and cache lifecycle. |

The current dashboard takes a typed `DashboardViewModel`. In Phase 6 it will be populated by authenticated API queries rather than changing its visual components or duplicating backend rules in the browser.

## Design system

The Tailwind theme defines a neutral canvas, white surfaces, restrained slate typography, and one clinical-teal action color. Reusable `Button` variants use Radix Slot and class-variance-authority, so links and buttons keep the same accessible visual semantics without duplicating styles.

## Verification

`npm run typecheck` and `npm run build` both passed. The build prerendered `/` and `/dashboard` successfully. The in-app browser connector was unavailable in this workspace, so visual browser automation could not run; the successful optimized build remains the verification available here.
