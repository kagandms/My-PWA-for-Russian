# Agent Instructions — My PWA for Russian (`ru-tr-sozluk`)

## Environment & Dependencies
- Node.js ESM (`type: "module"`, `npm ci`, `package-lock.json`) with Vercel serverless functions (`api/`), Upstash Redis, and Web Push.

## Commands
| Task | Command |
|------|---------|
| Run single test file | `node --test tests/<file>.test.js` |
| Run full test suite | `npm test` |
| Vocabulary import dry-run | `npm run vocab:dry-run` |
| Vocabulary enrichment sample | `npm run vocab:enrichment:sample` |
| Corpus quality gate sample | `npm run vocab:enrichment:quality:sample` |

## External References
| Need | File |
|------|------|
| Push notification setup | `docs/push-notifications.md` |
| AI handoff & architecture notes | `Ru-Tr-AI-Handoff-Plan.md` |
| Roadmap & reports | `My_PWA_for_Russian_Gelistirme_Yol_Haritasi_Implementation_Ready_v2.md`, `Proje_Raporu.md` |

## Key Conventions & Invariants
- Always run vocabulary/corpus scripts in dry-run or `--sample` mode before using `--apply` (`package.json` scripts).
- Run `npm test` (or targeted `node --test tests/<file>.test.js` during iteration, then full `npm test`) before committing.
- Preserve `vercel.json` cron routes (`/api/push/send-10`, `/api/push/send-19`), `sw.js` offline/push handlers, and Upstash/VAPID env boundaries (`.env.example`).
- Never commit `.env` files, API keys, or VAPID private keys.
- Keep historical audit/review snapshots under `docs/` read-only unless explicitly updating content batches.
