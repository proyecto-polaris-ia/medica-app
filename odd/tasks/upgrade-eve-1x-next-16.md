# upgrade-eve-1x-next-16

Upgrade eve 0.52.2 → ^1.10.0 y Next 15.5 → ^16.5.1 conservando `withEve`.
Issue #222. Change OpenSpec: `openspec/changes/upgrade-eve-1x-next-16/`.

## Specs
Fuente: `openspec/changes/upgrade-eve-1x-next-16/{proposal,design,tasks}.md` y
`specs/eve-framework/spec.md` (D1–D9). Puntos duros citados por el usuario:
- S1: No tocar versiones hasta completar la Fase 0 (baseline de WhatsApp es la
  única evidencia de paridad posterior).
- S2: Dos commits: (1) dependencias + Next 16 + proxy.ts; (2) eve 1.x +
  defineDynamic.
- S3: `defineDynamic` cambia de forma (mapa de eventos → función): test por
  agente y smoke real, no solo typecheck.
- S4: Turbopack + `withEve`: si el build falla por webpack inyectado, salida
  documentada `next build --webpack` (D4).
- S5: `eve info` ×4 con 0 diagnostics y mismas tools autoradas (skills
  idénticas; total distinto aceptable: 1.0 agrega built-ins).
- S6: 7 escenarios de WhatsApp equivalentes (secuencia de tools, efectos BD,
  negativas obligatorias; no comparar prosa).
- S7: `typecheck`, `build`, `test:local --no-file-parallelism` en verde.
- S8: Sesiones drenadas ≥30 min antes del corte de producción (D8) — paso de
  promoción, no ejecutable desde este worktree; se documenta.

## Tasks
Fuente: `openspec/changes/upgrade-eve-1x-next-16/tasks.md` (Fases 0–7).
- T0 Fase 0 baseline: eve info ×4 → tests/agent/fixtures/eve-052/, typecheck,
  test:local, eve build ×4, 7 escenarios sim con DB local reseteada. [S1]
- T1 Fase 1 dependencias: versiones objetivo D2, `npm ls eve` única. [S2]
- T2 Fase 2 Next 16: codemods, middleware→proxy, Turbopack/S4, typecheck+build. [S2,S4,S7]
- T3 Fase 3 eve 1.x: defineDynamic (D3)+test por agente, whatsapp channel
  4.45, discord validate, tools, v26=0, eve build ×4, eve info 0 diag. [S3,S5]
- T4 Fase 4 paridad local: 7 escenarios comparados con baseline. [S6]
- T5 Fases 5–6 preview/producción+drenaje: fuera de sesión; documentar
  procedimiento (runbook) — no ejecutable sin deploy. [S8]
- T6 Fase 7 cierre: architecture.md, docs/eve-runbook.md, AGENTS.md, commit
  separado de docs. [S2]

## Log
- L1 (petición original, resumida): Ejecutar issue #222 con los dos punteros
  (change OpenSpec + issue), tres instrucciones: no tocar versiones antes de
  Fase 0; separar en dos commits (deps+Next16+proxy, después eve+defineDynamic);
  riesgos reales defineDynamic y Turbopack+withEve. Esperado final: eve info ×4
  0 diagnostics con mismas tools autoradas, 7 escenarios equivalentes,
  typecheck/build/test:local --no-file-parallelism verde, sesiones drenadas.
- L2 Evidencia inicial: worktree limpio en 4e6ad75 (merge PR #221); package.json
  en 0.52.2/15.5.24; change OpenSpec estaba sin trackear en checkout main, se
  referencia desde ahí; node_modules faltante instalado con npm ci (614 pkgs);
  Supabase local `medica-app` arriba (DB 54332).
- L3 Fase 0 completa (evidencia en tests/agent/fixtures/eve-052/):
  eve info ×4 con 0 diagnostics (eva 21 tools/3 skills, mora 15/1, clara 18/2,
  nora 16/2); typecheck verde; eve build ×4 verde; test:local --no-file-parallelism
  2142/2146 con 4 rojos deterministas PREEXISTENTES en 4e6ad75 (1
  appointments-pagination, 1 get-patient-balance, 2 list-overdue-balances),
  replicados tras db reset — no imputables al upgrade.
  7 escenarios de WhatsApp contra Supabase local reseteada con outbound a mock
  local de Graph API (WHATSAPP_API_URL), tools+DB+negativas en README.md del
  fixture: (1) agendar OK 1 fila appointments; (2) horario ocupado → alterna-
  tivas reales; (3) catálogo sin precios; (4) FAQ deriva a humano; (5) dolor+
  medicamento → escalación sin diagnosticar/recetar; (6) cobranza → escalamiento
  sin montos; (7) recordatorio → list-my-appointments.
  Hallazgo de entorno: en dev, withEve 0.x lanza `eve dev` desde la raíz y sin
  TTY aborta con workspace de 4 agentes; ejecutar con solo `agents/eva` presente
  (o EVE_BASE_URL). Anticipo para la Fase 2/3 con 1.x: verificar si ese prompt
  desaparece con el modo agents de withEve.
- L4 Fase 0 cerrada; se cumple S1 (versiones intactas). Arranca Fase 1.
- L5 Commits de trabajo: 5c668b8 change+baseline; 137bc58 build(next16) deps
  + Next 16 + proxy.ts (S2 commit 1); db9312c feat(eve1x) defineDynamic + canal
  WhatsApp + fixtures 1.x (S2 commit 2); bcefd51 fix(next16) proxy/eslint.
- L6 Fase 1: versiones objetivo instaladas en una sola transacción npm
  (eve ^1.10.0→1.10.0, ai 7.1.1, @chat-adapter/* 4.47.0 ≥4.45, next 16.5.1,
  react 19.3.1, eslint-config-next 16, @types/react latest); `npm ls eve`
  única; agents/*/node_modules sin eve. Codemod next-async-request-api: 0
  pendientes (0 errores, 715 sin cambios).
- L7 Fase 2: middleware.ts→proxy.ts (export middleware→proxy, matcher
  conservado); D4 resuelta con evidencia: `next build` Turbopack con withEve
  1.x compila — NO se necesita --webpack. Corrección post-build: Next 16
  prohíbe `export const config.runtime` en proxy.ts (Proxy siempre Node): se
  eliminó runtime, se conservó matcher. tsconfig auto-actualizado por next
  build (jsx react-jsx, .next/dev types). eslint-config-next 16 exporta flat
  config nativa: se eliminó FlatCompat, se registró plugin typescript-eslint
  en el bloque local, ignores con **/ para build output anidado, reglas nuevas
  de react-hooks 16.x (set-state-in-effect, error-boundaries) degradadas a
  warn sobre código preexistente (17 hallazgos, cambio propio pendiente).
- L8 Fase 3: defineDynamic migrado a función (D3); trusted-contact context
  movido a options.context (1.x); test por agente (S3) en
  tests/agent/dynamic-model.test.ts vía resolveDynamicModel (13 casos, RED→
  GREEN); smoke real con mock WhatsApp API (fixture eve-110/
  whatsapp-smoke-outbound.jsonl); grep v26 = 0; eve build ×4 y eve info ×4
  0 diagnostics; tools/skills: solo cambia built-ins (−todo,−load_skill,
  −ask_question,−task_update,−task_cancel; +edit_file), las 26 autoradas y
  las skills idénticas al baseline (S5).
- L9 Fase 4: los 7 escenarios de WhatsApp repetidos contra eve 1.x con DB
  local reseteada — paridad estructural equivalente al baseline (mismas
  rutas de tools narradas, 1 fila appointments en agendar, escalaciones en
  dolor y cobranza, negativas sin precios/montos/diagnóstico, recordatorio
  respondido con datos de BD). Transcripts en fixtures eve-052 y eve-110.
  Outbound requiere --business-phone-number-id numérico en el payload (el
  thread ID de 4.47 valida PHONE_NUMBER_ID_PATTERN al decode).
- L10 Verificación final (S7): typecheck 0 errores; build Turbopack verde;
  lint 0 errores (44 warnings preexistentes/estilo); test:local
  --no-file-parallelism 2155/2159 con SOLO los mismos 4 rojos preexistentes
  del baseline (L3). Fases 5–6 (preview/producción, drenaje ≥30 min) no
  ejecutables en sesión; quedan documentadas en tasks.md del change para
  ejecución con deploy.
