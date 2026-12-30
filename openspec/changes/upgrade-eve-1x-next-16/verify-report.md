# Verify report: upgrade-eve-1x-next-16

Fecha: 2026-12-08 · Rama: `eliumontoya/upgrade-eve-1.x-next.js-16-base-para-discord-gat` · Base: `4e6ad75`
Issue: [#222](https://github.com/proyecto-polaris-ia/medica-app/issues/222)

## Resultado por verificación

| Verificación | Resultado | Evidencia |
|---|---|---|
| `npx eve info --agent <a>` ×4 (eve 1.10.0) | 0 errors, 0 warnings en eva, mora, clara, nora | `tests/agent/fixtures/eve-110/info-*.json` (baseline 0.x en `tests/agent/fixtures/eve-052/`) |
| Tools autoradas y skills vs baseline | **Idénticas** en los 4 agentes; solo cambia built-ins (−`todo`, −`load_skill`, −`ask_question`, −`task_update`, −`task_cancel`; +`edit_file`) | diff de fixtures eve-052 vs eve-110 |
| `npm run typecheck` | 0 errores | salida de `tsc --noEmit` |
| `npm run build` | Turbopack verde, `ƒ Proxy (Middleware)` registrado; **no** hizo falta `--webpack` (D4) | salida de `next build` |
| `npm run lint` | 0 errores, 44 warnings (preexistentes/estilo; reglas nuevas de react-hooks 16 degradadas a warn) | salida de `eslint .` |
| `eve build` ×4 | OK en eva, mora, clara, nora | logs de build |
| `npm run test:local -- --no-file-parallelism` | 2155/2159; los únicos 4 rojos son los **mismos deterministas del baseline en `4e6ad75`** (1 `appointments-pagination`, 1 `get-patient-balance`, 2 `list-overdue-balances`) — cero regresiones | salida vitest |
| Smoke real WhatsApp (eve 1.x, DB local reseteada) | agendar cita con `booking-flow → resolve-patient → check-availability → book-appointment` (1 fila en `appointments`), horario ocupado → alternativas reales, catálogo sin precios, FAQ honesta, dolor+medicamento → escalación, cobranza → escalamiento, recordatorio → datos de BD | `tests/agent/fixtures/eve-110/whatsapp-smoke-outbound.jsonl` |
| Baseline WhatsApp 0.x (Fase 0) | 7 escenarios capturados contra DB local reseteada, outbound a mock local de Graph API | `tests/agent/fixtures/eve-052/whatsapp-scenarios/` |
| Test por agente de `defineDynamic` (S3) | 13 casos: precedencia por agente, aislamiento, lectura lazy de env, context window, provider handle | `tests/agent/dynamic-model.test.ts` |
| Consumidores de eventos v26 | 0 (`grep -rn "message\.completed\|turn\.started\|actions\.requested" agents src app`) | salida del grep |
| `npm ls eve` | única versión (1.10.0); `agents/*/node_modules` sin eve | salida npm |

## Notas honestas

- **0.1 (congelar deploys)**: la rama se creó y ningún deploy fue disparado
  durante el trabajo; el congelamiento formal de producción es parte de la
  ventana de la Fase 6 (runbook).
- **2.1 (codemods)**: `next-async-request-api` corrió (0 pendientes, 715
  archivos sin cambios); la subida a Next 16.5.1 se hizo vía instalación
  directa en la misma transacción npm que eve 1.10 (peer `next ^16`), que es
  el resultado que el codemod `upgrade` habría producido.
- **2.5 (Turbopack)**: `withEve` 1.x no inyecta webpack que rompa el build;
  no se necesita `next build --webpack`.
- **Lint**: `eslint-config-next@16` exporta flat config nativa; las reglas
  nuevas de react-hooks 16 (`set-state-in-effect`, `error-boundaries`) marcan
  17 hallazgos de código preexistente y se dejaron en `warn` (cambio propio
  pendiente, fuera de alcance de #222).
- **4 rojos preexistentes**: replicados tras `supabase db reset` en `4e6ad75`
  ANTES del upgrade (baseline) — no son regresiones de este cambio.
- **Fases 5–6 (preview, producción, drenaje ≥30 min)**: requieren deploy;
  procedimiento documentado en `docs/eve-runbook.md`
  §«Upgrade eve 1.x + Next 16». Se ejecutan **después** del merge.
- **7.3 / 7.4 abiertas**: `AGENTS.md` no requiere cambio (el flujo
  dev/build no cambió para el desarrollador) y el archive del change va al
  cierre de las Fases 5–6.
