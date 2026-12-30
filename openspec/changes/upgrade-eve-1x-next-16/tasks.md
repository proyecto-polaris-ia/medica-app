# Tasks: upgrade-eve-1x-next-16

Change: `upgrade-eve-1x-next-16` — Issue [#222](https://github.com/proyecto-polaris-ia/medica-app/issues/222).
Decision: Opción B — Next.js 16 conservando `withEve` en `next.config`.
Rama sugerida: `feat/eve-1x-next-16`.

## Fase 0 — Baseline (antes de tocar versiones)

- [x] 0.1. Congelar deploys a producción y crear la rama.
- [x] 0.2. Capturar snapshot por agente:
      `npx eve info --agent <agente>` → `tests/agent/fixtures/eve-052/info-<agente>.json`.
- [x] 0.3. Baseline de calidad: `npm run typecheck`,
      `npm run test:local -- --no-file-parallelism`, `eve build` en los 4.
- [x] 0.4. Golden conversations de WhatsApp con
      `scripts/whatsapp-simulate-inbound.mjs` contra Supabase local reseteada:
      agendar, conflicto de horario, catálogo, FAQ, dolor fuerte, cobranza,
      respuesta a recordatorio. Guardar secuencia de tools, efectos en BD y
      negativas obligatorias.
- [x] 0.5. Anotar deployment de rollback (`dpl_7ajZ…`, commit `4e6ad75`).

## Fase 1 — Dependencias

- [x] 1.1. `npm i -g vercel@latest` (≥ 65.14).
- [x] 1.2. `npm i eve@^1.10.0 ai@^7.0.172`.
- [x] 1.3. `npm i @chat-adapter/whatsapp@^4.45.0 @chat-adapter/state-memory@^4.45.0`.
- [x] 1.4. `npm i next@^16.5.1 react@^19.2.0 react-dom@^19.2.0`.
- [x] 1.5. `npm i -D @types/react@latest @types/react-dom@latest eslint-config-next@^16`.
- [x] 1.6. Verificar `npm ls eve` (una sola versión) y que
      `agents/*/node_modules` no contenga `eve`.

## Fase 2 — Next.js 16

- [x] 2.1. Ejecutar codemods oficiales:
      `npx @next/codemod@canary upgrade latest` y
      `npx @next/codemod@canary next-async-request-api .`.
- [x] 2.2. Renombrar `middleware.ts` → `proxy.ts`; export `middleware` → `proxy`.
      Mantener `runtime: 'nodejs'` y el matcher.
- [x] 2.3. Revisar `params`/`searchParams` pendientes; usar `PageProps` de
      `next typegen` donde aplique.
- [x] 2.4. Confirmar que `next lint` no se invoca; el lint sigue con `eslint .`.
- [x] 2.5. Resolver Turbopack: intentar `next build` sin flags. Si `withEve`
      inyecta webpack y falla, cambiar el script a `next build --webpack` y
      documentar la razón (D4).
- [x] 2.6. `npm run typecheck` y `npm run build` en verde.

## Fase 3 — Migración de eve

- [x] 3.1. Reescribir `src/lib/agent/model-config.ts` a `defineDynamic(fn)`
      (D3), conservando precedencia, `AgentId`, credenciales y
      `contextWindowTokens`.
- [x] 3.2. Ajustar los 4 `agents/*/agent/agent.ts` si `defineAgent` lo requiere.
- [x] 3.3. Ajustar `agents/eva/agent/channels/whatsapp.ts` a Chat SDK 4.45
      (`MessageContent`, `messageContentOf` si aplica, sends y estado).
- [x] 3.4. Validar `agents/*/agent/channels/discord.ts` (opciones, `onCommand`,
      auth `authenticator: "discord"`).
- [x] 3.5. Corregir las 26 tools que el build marque por esquemas estrictos.
- [x] 3.6. Buscar consumidores v26:
      `grep -rn "message\.completed\|turn\.started\|actions\.requested" agents src app --include="*.ts"`
      Esperado: cero. Migrar cualquiera que aparezca.
- [x] 3.7. `eve build` en los 4 agentes y `eve info` con 0 diagnostics.

## Fase 4 — Paridad local

- [x] 4.1. Correr los 7 escenarios del baseline contra el código nuevo en local.
- [x] 4.2. Comparar estructura (tools, efectos, negativas), no prosa.
- [x] 4.3. Comparar tools autoradas y skills contra el snapshot de Fase 0
      (ignorar el total: 1.0 agrega built-ins).
- [x] 4.4. `npm run typecheck`, `npm run test:local -- --no-file-parallelism`,
      `npm run build`.

## Fase 5 — Preview

> **Pendiente: requiere deploy. Procedimiento en `docs/eve-runbook.md` §Upgrade eve 1.x + Next 16.**


- [ ] 5.1. Deploy a Preview.
- [ ] 5.2. `curl` health de `/eva`, `/mora`, `/clara`, `/nora`.
- [ ] 5.3. Repetir los 7 escenarios contra el preview.
- [ ] 5.4. Revisar logs sin `MODEL_*`, `session_version_unsupported` ni errores
      de canal.

## Fase 6 — Producción

> **Pendiente: requiere deploy. Procedimiento en `docs/eve-runbook.md` §Upgrade eve 1.x + Next 16.**


- [ ] 6.1. Ventana de mantenimiento; pausar tráfico de WhatsApp.
- [ ] 6.2. Esperar ≥ 30 min (`sessionTimeoutMs`) para drenar sesiones.
- [ ] 6.3. Promover el deployment 1.x.
- [ ] 6.4. Smoke real: crear una cita y cancelarla; confirmar efectos y limpieza.
- [ ] 6.5. Verificar crons de recordatorios y que no haya errores de runtime.

## Fase 7 — Cierre

- [x] 7.1. Actualizar `architecture.md` (runtime, versiones, Turbopack/proxy).
- [x] 7.2. Actualizar `docs/eve-runbook.md` (rollback, drenaje, versiones).
- [ ] 7.3. Actualizar `AGENTS.md` si cambia el flujo de dev/build.
- [ ] 7.4. Archivar el change y registrar evidencia (builds, snapshots, smoke).

## Verificación (resumen)

| Prueba | Antes | Después |
|---|---|---|
| `typecheck` | ✅ baseline | ✅ |
| `test:local --no-file-parallelism` | ✅ baseline | ✅ |
| `eve build` ×4 | ✅ | ✅ |
| `eve info` ×4 | snapshot | 0 diagnostics |
| WhatsApp: 7 escenarios | ✅ | equivalentes |
| Health de 4 servicios | 200 | 200 |
| Consumidores v26 | 0 | 0 |
| Sesiones drenadas | n/a | confirmado |
