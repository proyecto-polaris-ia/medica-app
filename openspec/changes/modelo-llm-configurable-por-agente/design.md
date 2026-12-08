# Design: Modelo LLM configurable por agente

Change: `modelo-llm-configurable-por-agente` — Issue
[#219](https://github.com/proyecto-polaris-ia/medica-app/issues/219).

## Context

Los cuatro `agents/*/agent/model.ts` son copias (lógica idéntica, comentarios
que divergieron) que leen `WHATSAPP_AGENT_LLM_MODEL/_API_KEY/_BASE_URL` y
declaran `CONTEXT_WINDOW_TOKENS = 64000`. La redacción de borradores de Clara
(`src/lib/admin/follow-up/draft-llm.ts`) lee las mismas variables con su
propio default. El issue propone precedencia por agente y un módulo central
puro.

## Goals / Non-Goals

- **Goals:** aislamiento de modelo por agente, retrocompatibilidad exacta,
  un único lugar para precedencia + normalización de prefijo, lecturas lazy
  intactas, docs coherentes.
- **Non-Goals:** reasoning effort, eval de modelos, rotación de proveedor,
  migraciones, dependencias nuevas, tocar `travelhub-app`.

## Decisions

### D1 — Módulo central puro en `src/lib/agent/model-config.ts`

- `type AgentId = 'eva' | 'mora' | 'clara' | 'nora'`
- `DEFAULT_AGENT_MODEL = 'deepseek-v4-flash'`,
  `DEFAULT_CONTEXT_WINDOW_TOKENS = 64000`
- `resolveAgentModelConfig(agentId, env)`: **pura** — recibe el env por
  parámetro (`Record<string, string | undefined>`), NO lee `process.env`
  por dentro. Aplica la precedencia y devuelve
  `{ apiKey, baseURL, modelName, contextWindowTokens }`.
- `createAgentDynamicModel(agentId)`: construye el `defineDynamic` con el
  provider OpenAI-compatible y el header `x-opencode-session`, leyendo
  `process.env` **dentro** de `step.started` (lazy intacta).
- Normalización de prefijo `proveedor/modelo` en un solo lugar.
- Sin imports de Next.js, sin I/O, sin side effects en module load.

El único import externo del módulo es `defineDynamic` de eve (necesario para
`createAgentDynamicModel`). Nota: la resolución pura sigue testeable sin
eve; el lado dinámico ya está cubierto por el contrato actual de
`tests/agent/model.test.ts` (lazy read).

### D2 — Wrappers delgados que conservan la API pública

Cada `agents/<agente>/agent/model.ts` exporta lo de hoy:

```ts
// agents/eva/agent/model.ts — forma conceptual
import { createAgentDynamicModel, resolveAgentModelConfig } from
  "../../../src/lib/agent/model-config";

export function resolveModelConfig(env: Record<string, string | undefined>) {
  return resolveAgentModelConfig("eva", env);
}
export function createDynamicModel() {
  return createAgentDynamicModel("eva");
}
```

Descripción: el wrapper solo fija el `AgentId` y reexporta; la precedencia,
el default y el recorte de prefijo viven una vez en el módulo central.
Verificación: `tests/agent/model.test.ts` sigue importando desde
`agents/eva/agent/model` y debe pasar sin cambios de semántica.

### D3 — Ruta de import: relativa, no alias `@/`

- `agent.ts` ya importa `./model` con ruta relativa (`agents/eva/agent/agent.ts:3`,
  `agents/clara/agent/agent.ts:3`); no hay precedente de alias `@/` dentro de
  `agents/` (`grep` sin resultados) y no hay configuración visible de bundler
  de eve (`eve.json`/package.json por agente inexistentes) que garantice que
  `tsconfig paths` se apliquen al build de cada agente.
- Por eso el wrapper usa `../../../src/lib/agent/model-config` (desde
  `agents/eva/agent/` sube tres niveles a la raíz del repo). Para mora, clara
  y nora, la misma ruta relativa del mismo nivel (`agents/<agente>/agent/`).
- **Validación:** `eve build` en los cuatro agentes durante el apply
  (Fase D del issue).
- **Plan B (si el cruce falla):** replicar el módulo dentro de cada agente
  (por ejemplo `agents/<agente>/agent/model-config.ts` local) y que cada
  wrapper importe su copia local. Costo: vuelven las cuatro copias, pero con
  resolución por agente correcta y sin precedencia duplicada en cada una
  (cada copia es byte-identical del módulo central). Se huye del alias
  porque el build podría no resolverlo y el error solo aparecería en
  runtime en Vercel.

### D4 — Precedencia y aislamiento

- Variables por agente: `EVA_AGENT_LLM_MODEL`, `MORA_AGENT_LLM_MODEL`,
  `CLARA_AGENT_LLM_MODEL`, `NORA_AGENT_LLM_MODEL`; idem sufijos
  `_CONTEXT_TOKENS`, `_API_KEY`, `_BASE_URL`.
- `resolveAgentModelConfig(agentId, env)` compone el nombre de la variable por
  agente con `agentId` normalizado a mayúsculas: `${AGENT_ID_UPPER}_AGENT_LLM_MODEL`
  etc. Precedencia: variable del agente → compartida → default.
- El aislamiento es estructural: la resolución de Eva solo consulta
  `EVA_AGENT_LLM_*`, `WHATSAPP_AGENT_LLM_*` y los defaults; nunca la variable
  de otro agente. Cubierto por test (definir la de Clara no mueve a Eva).

### D5 — Context tokens: parseo numérico y default

- `*_AGENT_LLM_CONTEXT_TOKENS` se parsea como entero positivo
  (`Number.parseInt`); inválido o ausente → default `64000` (sin
  comportamiento nuevo silencioso: un valor inválido devuelve el default).
- Se documenta la advertencia: la ventana declarada debe coincidir con el
  modelo elegido; ajustarla al cambiar de modelo.

### D6 — Clara: dos rutas, un contrato

- `draft-llm.ts` importa las constantes y la normalización del módulo central
  (import `@/lib/agent/model-config` está permitido aquí: ya vive en `src/lib`,
  donde el alias sí está testeado — `vitest.config.ts:13`, `tsconfig.json:24`
  y las tools de Clara ya importan `@/lib/...`).
- `createDraftProviderFromEnv()` resuelve con el env de `process.env` en cada
  llamada (lazy vigente), manteniendo fail-closed: sin `apiKey`/`baseURL` →
  `null` → plantilla. Se elimina `DEFAULT_DRAFT_MODEL` local.
- `agent.ts` de Clara consume `createDynamicModel()` (wrapper) sin cambios.

### D7 — Limpieza de comentarios divergentes

Los comentarios truncados y referencias a subagentes que ya no existen —
por ejemplo los comentarios sin texto final de mora y nora y la mención a
"every declared subagent" de Eva — desaparecen al reescribir como wrappers;
cada wrapper lleva un comentario propio y correcto.

## Open Questions

- Ninguna abierta que bloquee el apply. Riesgo principal (import cruzado) ya
  tiene plan B en D3.

## Testing Strategy

- **RED (Fase A):** `tests/agent/model-config.test.ts` cubre: default sin
  env; `EVA_AGENT_LLM_MODEL` gana sobre la compartida; aislamiento (definir
  `CLARA_AGENT_LLM_MODEL` no mueve a eva/mora/nora); fallback a la compartida;
  recorte de prefijo `opencode-go/deepseek-v4-flash` → `deepseek-v4-flash`;
  `contextWindowTokens` default `64000` y override por
  `<AGENTE>_AGENT_LLM_CONTEXT_TOKENS`; override por agente de `apiKey`/`baseURL`
  con fallback a las compartidas; lazy (dos llamadas con env distinto →
  modelos distintos). Además, caso nuevo en `draft-llm.test.ts`: la variable
  de Clara gobierna la ruta de redacción y sin ella cae a la compartida.
- **GREEN (Fase B):** implementar módulo + wrappers + draft-llm. Los tests
  RED pasan; `tests/agent/model.test.ts` sigue pasando sin cambios de
  semántica (prev behavior pin).
- **Verificación (Fase D):** `npx tsc --noEmit`; centrarse en
  `npm test -- tests/agent/model-config.test.ts tests/agent/model.test.ts
  tests/agent/clara src/lib/admin/follow-up` (paths focalizados, evitando la
  fragilidad preexistente de la suite completa con `.worktrees/`);
  `eve build` x4 y `eve info --agent <agente>` x4 → 0 diagnostics.

## Migration Plan

- Sin migración de datos ni feature flag: el módulo central reemplaza la
  lógica copiada en el mismo commit; sin env nuevas configuradas, el
  comportamiento observable no cambia. Las variables nuevas documentadas en
  `.env.local.example` y `architecture.md` quedan inertes hasta que el
  operador las configure.

## Risks / Trade-offs

- **Import cruzado `agents/* → src/lib`:** mitigación con `eve build` x4 y
  plan B local en D3.
- **Ventana declarada ≠ modelo real:** documentado con advertencia (D5).
- **Expectativa de "mover a todos":** la compartida sigue siendo fallback;
  precedencia documentada y testeada.
