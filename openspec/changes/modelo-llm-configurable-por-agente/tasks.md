# Tasks: modelo-llm-configurable-por-agente

Change: modelo-llm-configurable-por-agente — Issue [#219](https://github.com/proyecto-polaris-ia/medica-app/issues/219).

TDD estricto (`strict_tdd: true`): cada tarea de código entra con tests RED
primero. Referencias a escenarios D# del `design.md`.

## Fase 0 — Artefactos

- [x] 0.1. `proposal.md`, `specs/eve-framework/spec.md` (delta), `design.md`
      con rutas de archivo concretas. (D1–D7)

## Fase 1 — Tests primero (RED)

- [ ] 1.1. Crear `tests/agent/model-config.test.ts` con los casos del issue:
      default sin env; `EVA_AGENT_LLM_MODEL` gana sobre
      `WHATSAPP_AGENT_LLM_MODEL`; aislamiento (definir
      `CLARA_AGENT_LLM_MODEL` no mueve a eva/mora/nora); fallback a la
      compartida; recorte de prefijo `opencode-go/deepseek-v4-flash` →
      `deepseek-v4-flash`; `contextWindowTokens` default `64000` y override
      por `<AGENTE>_AGENT_LLM_CONTEXT_TOKENS`; override por agente de
      `apiKey`/`baseURL` con fallback a las compartidas; lazy (dos llamadas
      con env distinto → modelos distintos). (D4, D5, D1)
- [ ] 1.2. Caso nuevo en `src/lib/admin/follow-up/__tests__/draft-llm.test.ts`:
      `CLARA_AGENT_LLM_MODEL` controla el modelo de redacción y sin ella cae
      a la compartida. (D6)
- [ ] 1.3. Confirmar RED: correr los nuevos tests contra el código actual y
      verificar que fallan (no hay `src/lib/agent/model-config.ts` aún).

## Fase 2 — Resolver compartido (GREEN)

- [ ] 2.1. Crear `src/lib/agent/model-config.ts` según D1 (puro,
      constantes compartidas, precedencia, normalización de prefijo,
      `createAgentDynamicModel` con lecturas lazy).
- [ ] 2.2. Reescribir los cuatro `agents/{eva,mora,clara,nora}/agent/model.ts`
      como wrappers delgados que conservan su API pública y su `AgentId`
      (D2, D7).
- [ ] 2.3. Actualizar `src/lib/admin/follow-up/draft-llm.ts`: precedencia de
      Clara, constantes compartidas, sin `DEFAULT_DRAFT_MODEL` local;
      degradación a plantilla intacta (D6).
- [ ] 2.4. Limpieza de lectura directa: `grep -rn "WHATSAPP_AGENT_LLM_MODEL"
      agents src --include="*.ts"` solo debe mostrar lecturas dentro del
      módulo central (y, si acaso, constantes expuestas por wrappers).

## Fase 3 — Entorno y documentación

- [ ] 3.1. `.env.local.example`: agregar las cuatro variables
      `<AGENTE>_AGENT_LLM_MODEL`, `<AGENTE>_AGENT_LLM_CONTEXT_TOKENS` y los
      overrides opcionales de key/base URL; marcar `WHATSAPP_AGENT_LLM_*`
      como fallback legacy (incluye actualizar la nota de `:37`).
- [ ] 3.2. `architecture.md` (~`:355-370`): tabla de precedencia + nota de
      que la ventana declarada debe coincidir con el modelo elegido.
- [ ] 3.3. `docs/eve-runbook.md`, `docs/mora-discord-setup.md`,
      `docs/clara-discord-setup.md`, `docs/nora-discord-setup.md`: reemplazar
      "modelo compartido con Eva" por el contrato nuevo + advertencia de
      ajustar `*_AGENT_LLM_CONTEXT_TOKENS` al cambiar de modelo.

## Fase 4 — Verificación

- [ ] 4.1. `npx tsc --noEmit` (script `typecheck`).
- [ ] 4.2. Tests focalizados: `npm test -- tests/agent/model-config.test.ts
      tests/agent/model.test.ts tests/agent/clara src/lib/admin/follow-up`
      (paths focalizados; **no** interpretar la suite completa como señal de
      regresión — escanea `.worktrees/` con fallos ajenos a este change).
- [ ] 4.3. `eve build` en los cuatro agentes (incluye validar el import
      cruzado de D3; plan B local si falla).
- [ ] 4.4. `eve info --agent <agente>` → 0 diagnostics en los cuatro.
- [ ] 4.5. Revisión nativa RDD (si el switch está activo): assess del
      candidato y review si corresponde.

## Fase 5 — Cierre

- [ ] 5.1. Commit por unidad de trabajo (RED, GREEN, docs) con Conventional
      Commits.
- [ ] 5.2. `openspec archive` del change (si la CLI está disponible).
- [ ] 5.3. Push + PR «Closes #219» (decisión del usuario).

## Workload forecast

| Fase | Tipo | Estimación |
|---|---|---|
| Fase 1 (RED) | Tests nuevos | 1 archivo nuevo (~150-200 líneas) + 1 caso añadido |
| Fase 2 (GREEN) | Módulo + 4 wrappers + draft-llm | ~100-150 líneas nuevas; los cuatro `model.ts` se encogen de ~85 líneas a ~15 c/u |
| Fase 3 (docs) | Documentación | 6 archivos, ediciones acotadas |
| Fase 4 (verify) | Verificación | comandos existentes, sin código nuevo |
| Total | ~4 unidades de trabajo | ~1 slice de commits RED + 1 GREEN + 1 docs |

Decision needed before apply: **No** (sin decisión de chain strategy; el
change es un change backend acotado, sin stacked PRs).
