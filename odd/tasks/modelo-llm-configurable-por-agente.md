# Feature: modelo-llm-configurable-por-agente

Issue [#219](https://github.com/proyecto-polaris-ia/medica-app/issues/219) —
Modelo LLM configurable por agente (env vars por agente): cada agente raíz
(eva, mora, clara, nora) resuelve su propio modelo de LLM, con fallback a la
variable compartida legacy y default `deepseek-v4-flash`; Clara unifica su
ruta de borradores (`draft-llm.ts`) bajo el mismo contrato.

Estado: OpenSpec change `openspec/changes/modelo-llm-configurable-por-agente/`.

## Log

- L1 — Solicitud original (verbatim): «https://github.com/proyecto-polaris-ia/medica-app/issues/219».
  El issue trae el diseño completo verificado: precedencia
  `<AGENTE>_AGENT_LLM_MODEL → WHATSAPP_AGENT_LLM_MODEL → "deepseek-v4-flash"`,
  módulo central `src/lib/agent/model-config.ts`, wrappers delgados en los
  cuatro `agents/*/agent/model.ts`, unificación de la ruta de Clara
  (`draft-llm.ts` lee `CLARA_AGENT_LLM_MODEL`), `*_AGENT_LLM_CONTEXT_TOKENS`
  (default 64000) y overrides opcionales `*_AGENT_LLM_API_KEY/_BASE_URL`.
  Criterios: retrocompatibilidad exacta sin env nuevas, aislamiento entre
  agentes, lectura lazy, prefijo `proveedor/modelo` recortado, Fase A RED →
  Fase B GREEN → Fase C docs → Fase D verificación (`typecheck`, tests
  focalizados, `eve build` x4, diagnostics 0),Outside de alcance: reasoning
  effort, eval comparativo, rotación de proveedor, tocar `.worktrees/` ajenos.
- L2 — Ejecución: ciclo SDD completo (explore → propose → spec → design →
  tasks → apply → verify → archive → PR) en el worktree
  `medica-app-modelo-llm-configurable-por-agente-env-vars-por`, rama
  `feat/modelo-llm-configurable-por-agente`. Modo de persistencia: openspec
  (config.yaml presente). Commit por unidad de trabajo.

## Tareas

- [x] 1. Artefactos OpenSpec (proposal, spec delta, design, tasks con forecast)
      — `2a76a2f`
- [x] 2. Fase A RED: tests/agent/model-config.test.ts (precedencia, aislamiento,
      fallback, prefijo, context tokens, key/baseURL override, lazy)
      — `8baddde`
- [x] 3. Fase A RED: caso de `CLARA_AGENT_LLM_MODEL` en tests de draft-llm
      — `8baddde`
- [x] 4. Fase B GREEN: src/lib/agent/model-config.ts — `8baddde`
- [x] 5. Fase B GREEN: wrappers agents/{eva,mora,clara,nora}/agent/model.ts
      — `8baddde`
- [x] 6. Fase B GREEN: draft-llm.ts con precedencia de Clara y constantes
      compartidas (degradación a plantilla intacta) — `8baddde`
- [x] 7. Fase C: architecture.md + docs/eve-runbook.md + docs/{mora,clara,nora}
      -discord-setup.md — `16ad72c`; `.env.local.example` con las 12 variables
      nuevas vía git apply desde temp — `b803c90`
- [x] 8. Fase D: typecheck, tests focalizados (40 model + 212 clara/follow-up
      en verde), `eve build` x4, `eve info` x4 → 0 diagnostics — `afac36e`
- [x] 9. Commits por unidad de trabajo (docs → RED/GREEN → docs → fix tipados):
      `2a76a2f`, `8baddde`, `16ad72c`, `afac36e`
- [ ] 10. Nascent review (RDD): assess + review si aplica al candidato
- [ ] 11. Archive OpenSpec
- [x] 12. Push + PR https://github.com/proyecto-polaris-ia/medica-app/pull/221 (cierra #219)

Todo task cubre S# de la spec OpenSpec (ver change folder). Los detalles
verbatim del contrato están en el issue #219 y en los artefactos OpenSpec.

## Evidencia

- `2a76a2f` docs(openspec): propuesta del change
- `8baddde` feat(agents): resolución por agente + fallback legacy + draft-llm de Clara
- `16ad72c` docs(agents): precedencia documentada
- `b803c90` docs(env): variables por agente en .env.local.example (vía git apply)
- `afac36e` fix(agents): export del tipo `AgentEnv`

## Verificación (2026-10-08)

- `npm run typecheck` (tsc --noEmit): 0 errores.
- Tests focalizados: 19 (model) + 212 (clara/follow-up, 8 skipped
  preexistentes) en verde; RED observado antes del GREEN (1 archivo y 4
  tests nuevos fallando contra el código previo).
- `eve build` x4 en verde; `eve info` x4 → 0 diagnostics.
- Import cruzado `agents/* → src/lib` validado en build (plan B de D3 no
  requerido).

## Pendiente

- RDD review / push + PR (tareas 10–12 del issue; reassess si se prepara
  nuevo candidato).
