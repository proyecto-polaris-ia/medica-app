# Change: Modelo LLM configurable por agente (env vars por agente)

## Why

Hoy los cuatro agentes raíz del workspace (`eva`, `mora`, `clara`, `nora`)
resuelven su modelo desde **una sola variable de entorno compartida**:
`WHATSAPP_AGENT_LLM_MODEL` (`agents/eva/agent/model.ts:21`, copia idéntica en
los otros tres). Cambiar el modelo de Clara mueve también a Eva, Mora y Nora,
y no permite asignar modelos distintos según la carga de cada agente: Eva es
alto volumen y paciente-facing; Clara redacta texto que lee un humano; Mora y
Nora hacen consultas acotadas con tool calling.

Además existe una **segunda ruta de modelo** que no pasa por
`agents/*/agent/model.ts`: la redacción de borradores de seguimiento de Clara
vive en `src/lib/admin/follow-up/draft-llm.ts` y lee las mismas variables
compartidas (`draft-llm.ts:133-135`, `DEFAULT_DRAFT_MODEL` en `:35`). Si solo
se cambia `model.ts`, Clara conversaría con un modelo y redactaría borradores
con otro.

Este change cubre el issue
[#219](https://github.com/proyecto-polaris-ia/medica-app/issues/219).

## What Changes

- **Módulo central de resolución.** Se crea `src/lib/agent/model-config.ts`,
  TypeScript puro (sin Next.js, sin I/O, sin side effects en module load), con:
  - `type AgentId = 'eva' | 'mora' | 'clara' | 'nora'`
  - `DEFAULT_AGENT_MODEL = 'deepseek-v4-flash'` y
    `DEFAULT_CONTEXT_WINDOW_TOKENS = 64000`
  - `resolveAgentModelConfig(agentId, env)` — función **pura** que recibe el
    env (no lee `process.env` por dentro), aplica la precedencia
    `<AGENTE>_AGENT_LLM_* → WHATSAPP_AGENT_LLM_* → default` y devuelve
    `{ apiKey, baseURL, modelName, contextWindowTokens }`
  - `createAgentDynamicModel(agentId)` — devuelve el `defineDynamic` con el
    provider OpenAI-compatible y el header `x-opencode-session`, leyendo
    `process.env` dentro del evento `step.started` (lectura lazy intacta)
  - Normalización del prefijo `proveedor/modelo` en un solo lugar
- **Wrappers delgados por agente.** Cada `agents/<agente>/agent/model.ts`
  (eva, mora, clara, nora) queda como wrapper que conserva su API pública
  actual (`resolveModelConfig(env)`, `createDynamicModel()`), delegando en el
  módulo central con su propio `AgentId`. Los cuatro archivos dejan de
  duplicar lógica de resolución (solo divergían en comentarios).
- **Clara: unificar las dos rutas.** `src/lib/admin/follow-up/draft-llm.ts`
  resuelve el modelo con la precedencia de Clara
  (`CLARA_AGENT_LLM_MODEL → WHATSAPP_AGENT_LLM_MODEL → DEFAULT_AGENT_MODEL`)
  y usa las constantes compartidas, eliminando `DEFAULT_DRAFT_MODEL` local.
  La semántica de degradación a plantilla se mantiene intacta: si falta
  `apiKey` o `baseURL`, `createDraftProviderFromEnv()` devuelve `null` y no
  se toca la red (`draft-llm.ts:137`).
- **Contexto por agente.** `<AGENTE>_AGENT_LLM_CONTEXT_TOKENS` configura la
  ventana declarada (`modelContextWindowTokens`) por agente, con default
  `64000` que no cambia el comportamiento actual.
- **Overrides opcionales de credencial.** `<AGENTE>_AGENT_LLM_API_KEY` y
  `<AGENTE>_AGENT_LLM_BASE_URL` permiten a un agente usar su propio endpoint
  o credencial; por default caen a las variables compartidas
  (`WHATSAPP_AGENT_LLM_API_KEY/_BASE_URL`).
- **Ruta de import.** `agents/*/agent/model.ts` importa el módulo central con
  ruta **relativa** (`../../../src/lib/agent/model-config`), no el alias
  `@/`: `agent.ts` ya usa import relativo (`./model`) y no hay precedente de
  alias `@/` dentro de `agents/`, ni configuración visible que garantice que
  el bundler de eve resuelva `tsconfig paths`. Se valida con `eve build`; si
  el cruce falla, el plan B (replicar el módulo dentro de cada agente) queda
  documentado en `design.md`.
- **Limpieza de comentarios divergentes.** Los comentarios truncados y las
  referencias a subagentes que ya no existen desaparecen al reescribir los
  wrappers (Eva ya no menciona "every declared subagent").
- **Documentación.** `.env.local.example`, `architecture.md` y las cuatro
  docs de setup/runbook dejan de afirmar que el modelo es compartido único y
  describen la precedencia nueva (`architecture.md:361-363`,
  `.env.local.example:13-15` y `:37`, `docs/eve-runbook.md:139`,
  `docs/mora-discord-setup.md:60`, `docs/clara-discord-setup.md:58`,
  `docs/nora-discord-setup.md:56`).

### Alcance

- `src/lib/agent/model-config.ts` (nuevo), los cuatro `agents/*/agent/model.ts`
  (rewritten as wrappers) y `src/lib/admin/follow-up/draft-llm.ts`.
- Pruebas: `tests/agent/model-config.test.ts` (nuevo), `tests/agent/model.test.ts`
  (sigue cubriendo el contrato de Eva) y casos nuevos en
  `src/lib/admin/follow-up/__tests__/draft-llm.test.ts`.
- Documentación de variables y setup (Fase C del issue). Sin migraciones, sin
  escrituras en base de datos, sin dependencias nuevas y sin tocar
  `travelhub-app` (regla crítica del repo).
- **Fuera de alcance explícito** (del issue): reasoning effort de
  `defineDynamic` (no verificado cómo lo expone eve 0.52.2), eval comparativo
  de modelos y rotación de proveedor por agente (el override queda
  disponible, la migración es trabajo aparte).

## Capabilities

### Modified Capability: `eve-framework`

El delta se expresa como **ADDED Requirements** sobre la capability existente
`eve-framework` (`openspec/specs/eve-framework/spec.md`), que ya captura el
scaffold de eve (runtime config, `defineDynamic`, variables de entorno y
runbook). El baseline vigente no agrupa la resolución del modelo LLM como
requisito propio, así que el contrato nuevo entra como requisitos añadidos
sin modificar los existentes:

- **`Agent Model Resolution Per Agent`** — precedencia por agente
  (`<AGENTE>_AGENT_LLM_*` → `WHATSAPP_AGENT_LLM_*` → default), aislamiento
  entre agentes y retrocompatibilidad exacta sin env nuevas.
- **`Agent Model Context Window Configuration`** —
  `<AGENTE>_AGENT_LLM_CONTEXT_TOKENS` con default `64000`.
- **`Agent Credential Override`** — overrides opcionales
  `<AGENTE>_AGENT_LLM_API_KEY/_BASE_URL` con fallback a las compartidas.
- **`Shared Model Config Module`** — módulo central puro, wrappers delgados y
  lecturas de `process.env` solo lazy (dentro de `step.started` / cada
  llamada), nunca en module load.
- **`Clara Model Unification`** — `draft-llm.ts` responde a
  `CLARA_AGENT_LLM_MODEL` y mantiene su degradación fail-closed a plantilla.

La capability `clara-drafting` (`openspec/specs/clara-drafting/spec.md`) no se
modifica: su requisito de degradación sigue siendo el mismo observable; el
cambio solo altera de qué variable sale el nombre del modelo.

### Modified Capabilities (resumen)

- `eve-framework`: ADDED Requirements (el baseline de los requisitos existentes
  no cambia).
- Ninguna capability se elimina ni se reemplaza.

## Impacto

Archivos esperados (sin modificar `travelhub-app`):

| Área | Impacto | Descripción |
|---|---|---|
| `src/lib/agent/model-config.ts` | New | Módulo puro: constantes compartidas, `resolveAgentModelConfig(agentId, env)`, `createAgentDynamicModel(agentId)`, normalización del prefijo en un solo lugar. |
| `agents/eva/agent/model.ts` | Modified | Wrapper delgado: `resolveModelConfig(env)` y `createDynamicModel()` delegan en el módulo central con `agentId='eva'`. |
| `agents/mora/agent/model.ts` | Modified | Wrapper idem con `agentId='mora'`. |
| `agents/clara/agent/model.ts` | Modified | Wrapper idem con `agentId='clara'`. |
| `agents/nora/agent/model.ts` | Modified | Wrapper idem con `agentId='nora'`. |
| `src/lib/admin/follow-up/draft-llm.ts` | Modified | `createDraftProviderFromEnv()` resuelve `CLARA_AGENT_LLM_MODEL → WHATSAPP_AGENT_LLM_MODEL → DEFAULT_AGENT_MODEL`; se elimina `DEFAULT_DRAFT_MODEL` local. Degradación a plantilla intacta (`:137`). |
| `tests/agent/model-config.test.ts` | New | Contrato completo: default, precedencia, aislamiento por agente, fallback, prefijo, context tokens, overrides, lazy. |
| `tests/agent/model.test.ts` | Modified | Sigue verificando el contrato de Eva importando desde `agents/eva/agent/model` — sin cambios de semántica. |
| `src/lib/admin/follow-up/__tests__/draft-llm.test.ts` | Modified | Caso nuevo: `CLARA_AGENT_LLM_MODEL` controla el modelo de redacción y sin ella cae a la compartida. |
| `.env.local.example` | Modified | Cuatro `<AGENTE>_AGENT_LLM_*` documentadas; `WHATSAPP_AGENT_LLM_*` marcadas como legacy/fallback. |
| `architecture.md` | Modified | Sección de variables (~`:361-363`): precedencia y advertencia de ajustar `*_AGENT_LLM_CONTEXT_TOKENS` al cambiar de modelo. |
| `docs/eve-runbook.md`, `docs/{mora,clara,nora}-discord-setup.md` | Modified | Ya no afirman "modelo compartido con Eva"; describen el contrato por agente. |
| Dependencias / migraciones | Sin cambios | No se agregan librerías, no hay migración ni escritura en BD. |

## Decisions

| Decisión | Valor | Razón |
|---|---|---|
| Precedencia | `<AGENTE>_AGENT_LLM_* → WHATSAPP_AGENT_LLM_* → default` | Retrocompatible (sin env nuevas, comportamiento exacto); permite mover un agente sin mover a los demás. |
| Credenciales | Compartidas por default, override opcional por agente | Es el mismo proveedor; el override existe para el día que un agente migre a otro endpoint (#219). |
| Módulo central | `src/lib/agent/model-config.ts`, puro y compartido | Evita cinco copias de la misma lógica (cuatro `model.ts` + `draft-llm.ts`). |
| Lectura de env | Lazy: dentro de `step.started` / cada llamada; puro fuera | El contrato lazy ya está testeado (`tests/agent/model.test.ts:34-39`) y no debe romperse. |
| Prefijo `proveedor/modelo` | Normalización en el módulo único | El endpoint ya viene del `baseURL`; una sola implementación (#219). |
| Context window | `<AGENTE>_AGENT_LLM_CONTEXT_TOKENS`, default `64000` | Default intacto = sin cambio de comportamiento; configurable para modelos con ventana distinta. |
| Ruta de import | Relativa `../../../src/lib/agent/model-config`, no `@/` | `agent.ts` usa relativo; no hay precedente de alias `@/` en `agents/` ni garantía de que el bundler de eve aplique `tsconfig paths`. Fallback documentado en `design.md`. |
| Degradación de Clara | `null` de provider → plantilla, sin red | Fail-closed vigente (`draft-llm.ts:137`), no se toca. |

## Fuera de alcance

- Reasoning effort (`low`/`high`/`max`): no se verificó cómo lo expone
  `defineDynamic` de eve 0.52.2. No se implementa en este change.
- Eval comparativo de modelos (calidad de tool calling, fidelidad de cifras,
  prosa en español). El change solo habilita la configuración; la elección se
  decide después con medición.
- Rotación de proveedor por agente: el override de `apiKey`/`baseURL` queda
  disponible, pero migrar un agente a otro proveedor es trabajo aparte.
- Configurar las variables en Vercel / smoke tests reales en producción: son
  pasos operativos del issue (Fase D), fuera del código de este change.
- Cualquier edición dentro de `travelhub-app` o de
  `.worktrees/medica-app/**` (otro checkout).

## Riesgos

- **Ventana de contexto distinta al cambiar de modelo.** `modelContextWindowTokens`
  declarado debe coincidir con el modelo elegido. Mitigación:
  `<AGENTE>_AGENT_LLM_CONTEXT_TOKENS` por agente + advertencia en las seis
  referencias documentales; default `64000` intacto para no cambiar
  comportamiento oggi.
- **Expectativa rota al cambiar solo la variable compartida.** Alguien que
  cambie `WHATSAPP_AGENT_LLM_MODEL` esperando mover a todos encuentra que
  sigue siendo el fallback — comportamiento correcto y deseado. Mitigación:
  precedencia documentada y testeada.
- **`draft-llm.ts` desincronizado.** La ruta de redacción podría quedarse con
  su default viejo y Clara conversaría y redactaría con modelos distintos.
  Mitigación: tarea explícita en el apply + test que fija que
  `CLARA_AGENT_LLM_MODEL` gobierna ambas rutas.
- **Import cruzado `agents/* → src/lib` falla en el bundler de eve.** No hay
  precedente ni config visible de bundler. Mitigación: validar con
  `eve build` en los cuatro agentes durante el apply; plan B (replicar el
  módulo dentro de cada agente) documentado en `design.md` con su costo
  (vuelven las 4 copias, pero con resolución por agente correcta).
- **Artefactos de build obsoletos** (`.output`, `.vercel/output`, `.eve/`).
  No se editan; se regeneran con `eve build`. Ignorados por git.
- **Env vars de Vercel sin redeploy.** Aunque el código lee en runtime,
  Vercel exige redeploy para aplicar cambios de env var. Nota operativa en
  `docs/eve-runbook.md`.

## Rollback plan

- **Reversión por commit.** Revertir los commits del change devuelve los
  cuatro `model.ts` y `draft-llm.ts` a su lógica actual y des-aparece el
  módulo central; no hay feature flag ni estado que migrar.
- **Sin datos que revertir.** No hay migraciones ni escrituras en BD; el
  change no persiste estado.
- **Env vars nuevas son inertes tras el rollback.** Si se revierte el código,
  las variables `<AGENTE>_AGENT_LLM_*` configuradas en Vercel quedan sin
  efecto: nadie las lee. No rompen nada.
- **Retrocompatibilidad nativa.** Durante toda la vida del change, definir
  solo las variables legacy mantiene el comportamiento previo, así que una
  reversión incremental (por agente o por ruta) es posible sin tocar nada
  más.
- **Sin dependencias.** `package.json` no cambia; no hay nada que
  desinstalar.

## Criterios de éxito

- [ ] Existe `src/lib/agent/model-config.ts` con `resolveAgentModelConfig(agentId, env)`
      pura y la precedencia documentada; sin imports de Next.js ni I/O.
- [ ] Los cuatro `agents/*/agent/model.ts` son wrappers delgados que conservan
      su API pública (`resolveModelConfig(env)`, `createDynamicModel()`) y no
      duplican lógica de resolución.
- [ ] `CLARA_AGENT_LLM_MODEL` controla **tanto** la conversación de Clara como
      la redacción de borradores en `draft-llm.ts` (cubierto por test).
- [ ] Sin variables nuevas, el sistema se comporta exactamente igual que
      antes (fallback a `WHATSAPP_AGENT_LLM_*` y luego a `deepseek-v4-flash`
      / `64000`) — cubierto por test.
- [ ] Definir la variable de un agente no altera a los otros tres (cubierto
      por test de aislamiento).
- [ ] `contextWindowTokens` es configurable por agente vía
      `<AGENTE>_AGENT_LLM_CONTEXT_TOKENS` y su default sigue siendo `64000`.
- [ ] La lectura de env sigue siendo lazy — dos llamadas con env distinto
      devuelven modelos distintos (cubierto por test).
- [ ] El prefijo `proveedor/modelo` se recorta una sola vez, en el módulo
      central (cubierto por test).
- [ ] `grep -rn "WHATSAPP_AGENT_LLM_MODEL" agents src --include="*.ts"` solo
      muestra lecturas dentro de `src/lib/agent/model-config.ts` (y, si
      acaso, constantes expuestas por los wrappers).
- [ ] `npx tsc --noEmit`, tests focalizados (`tests/agent/model-config.test.ts`,
      `tests/agent/model.test.ts`, `tests/agent/clara`,
      `src/lib/admin/follow-up`), `eve build` x4 y `eve info --agent` x4 con
      0 diagnostics en verde.
- [ ] `.env.local.example`, `architecture.md` y las cuatro docs de setup ya
      no afirman que el modelo es compartido único y documentan la
      precedencia con la advertencia de context tokens.
- [ ] No se agregan dependencias y no se modifica `travelhub-app`.
