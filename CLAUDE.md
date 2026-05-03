# OpenMeet — Claude Code Context

## Project
Self-hosted video conferencing platform built on mediasoup. Monorepo with pnpm workspaces + Turborepo.

## Stack
- Runtime: Node.js 20 LTS + TypeScript 5
- SFU: mediasoup v3
- Server: Express 4, ws 8 (WebSocket), ioredis 5, pg 8
- Auth: jsonwebtoken 9, zod 3
- Monorepo: pnpm workspaces, Turborepo

## Package structure
```
packages/
  server/   — SFU node app (@openmeet/server)
  core/     — vanilla JS client SDK (@openmeet/core)  [not yet created]
  react/    — React hooks (@openmeet/react)            [not yet created]
  admin/    — admin dashboard                          [not yet created]
  embed/    — iframe room page                         [not yet created]
```

## Commands
```bash
# Install all deps
pnpm install

# Run server in dev mode
cd packages/server && pnpm dev

# Build all packages
pnpm build

# Lint (TypeScript type-check)
cd packages/server && pnpm lint
```

## Key files
- `packages/server/src/types.ts` — all shared TypeScript interfaces
- `packages/server/src/config.ts` — zod env validation
- `docs/superpowers/specs/2026-05-01-video-sdk-design.md` — full design spec
- `docs/superpowers/plans/2026-05-03-server-foundation.md` — implementation plan

## Allowed commands
Claude may run the following without asking:
- `pnpm install` and `pnpm lint` in any package
- `git add`, `git commit`, `git status`, `git log`, `git diff`
- `mkdir`, `ls`, `cat` for navigation
- `cd packages/server && pnpm dev` to start dev server

## Style
- TypeScript strict mode, no `any`
- No test files — implementation code only
- No comments unless the WHY is non-obvious
- Short, focused files — one responsibility per file
