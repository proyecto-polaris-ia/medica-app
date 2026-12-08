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
