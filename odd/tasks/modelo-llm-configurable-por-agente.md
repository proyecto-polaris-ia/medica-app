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

- [ ] 1. Artefactos OpenSpec (proposal, spec delta, design, tasks con forecast)
- [ ] 2. Fase A RED: tests/agent/model-config.test.ts (precedencia, aislamiento,
      fallback, prefijo, context tokens, key/baseURL override, lazy)
- [ ] 3. Fase A RED: caso de `CLARA_AGENT_LLM_MODEL` en tests de draft-llm
- [ ] 4. Fase B GREEN: src/lib/agent/model-config.ts
- [ ] 5. Fase B GREEN: wrappers agents/{eva,mora,clara,nora}/agent/model.ts
- [ ] 6. Fase B GREEN: draft-llm.ts con precedencia de Clara y constantes
      compartidas (degradación a plantilla intacta)
- [ ] 7. Fase C: .env.local.example + architecture.md + docs/eve-runbook.md +
      docs/{mora,clara,nora}-discord-setup.md
- [ ] 8. Fase D: typecheck, tests focalizados, `eve build` x4, `eve info` x4
- [ ] 9. Commits por unidad de trabajo (RED, GREEN, docs)
- [ ] 10. Nascent review (RDD): assess + review si aplica al candidato
- [ ] 11. Archive OpenSpec (si la CLI está disponible)
- [ ] 12. Push + PR que cierra #219 (decisión del usuario)

Todo task cubre S# de la spec OpenSpec (ver change folder). Los detalles
verbatim del contrato están en el issue #219 y en los artefactos OpenSpec.
