# Delta for Eve Framework

**Change**: modelo-llm-configurable-por-agente
**Baseline**: se añaden requisitos a la capability existente
`openspec/specs/eve-framework/spec.md`; los requisitos vigentes no se
modifican.

## ADDED Requirements

### Requirement: Agent Model Resolution Per Agent

Cada agente raíz (`eva`, `mora`, `clara`, `nora`) MUST resolver su modelo LLM
de forma independiente, aplicando esta precedencia:

```
<AGENTE>_AGENT_LLM_MODEL
  → WHATSAPP_AGENT_LLM_MODEL   (fallback legacy)
    → "deepseek-v4-flash"      (default)
```

La resolución MUST ser retrocompatible: sin variables nuevas configuradas,
el sistema SHALL comportarse exactamente igual que antes. Definir la variable
de un agente MUST NOT alterar el modelo de los otros tres agentes. El nombre
de modelo con prefijo `proveedor/modelo` MUST recortarse al componente de
modelo (el endpoint ya viene del `baseURL`).

#### Scenario: Default sin variables nuevas
- GIVEN ningún `<AGENTE>_AGENT_LLM_MODEL` ni `WHATSAPP_AGENT_LLM_MODEL` configurado
- WHEN cualquier agente raíz resuelve su modelo
- THEN el modelo MUST ser `deepseek-v4-flash`

#### Scenario: La variable del agente gana sobre la compartida
- GIVEN `EVA_AGENT_LLM_MODEL` y `WHATSAPP_AGENT_LLM_MODEL` configuradas
- WHEN Eva resuelve su modelo
- THEN el modelo MUST ser el de `EVA_AGENT_LLM_MODEL`
- AND MUST NOT ser el de `WHATSAPP_AGENT_LLM_MODEL`

#### Scenario: Aislamiento entre agentes
- GIVEN `CLARA_AGENT_LLM_MODEL` configurada con un modelo distinto
- WHEN Eva, Mora o Nora resuelven su modelo
- THEN cada uno MUST resolver su propia variable (o el fallback compartido)
- AND MUST NOT resolver el modelo configurado para Clara

#### Scenario: Fallback a la compartida cuando falta la del agente
- GIVEN `WHATSAPP_AGENT_LLM_MODEL` configurada y `EVA_AGENT_LLM_MODEL` ausente
- WHEN Eva resuelve su modelo
- THEN el modelo MUST ser el de `WHATSAPP_AGENT_LLM_MODEL`

#### Scenario: Prefijo de proveedor recortado
- GIVEN `EVA_AGENT_LLM_MODEL` con valor `opencode-go/deepseek-v4-flash`
- WHEN Eva resuelve su modelo
- THEN el componente de modelo MUST ser `deepseek-v4-flash`
- AND el endpoint MUST seguir viniendo del `baseURL`

### Requirement: Agent Model Context Window Configuration

La ventana de contexto declarada de cada agente MUST configurarse por agente
con `<AGENTE>_AGENT_LLM_CONTEXT_TOKENS`, con default `64000`. La ventana
SHOULD coincidir con el modelo elegido; la documentación MUST advertir este
ajuste al cambiar de modelo.

#### Scenario: Default de ventana intacto
- GIVEN ningún `<AGENTE>_AGENT_LLM_CONTEXT_TOKENS` configurado
- WHEN cualquier agente raíz declara su ventana de contexto
- THEN `modelContextWindowTokens` MUST ser `64000`

#### Scenario: Override de ventana por agente
- GIVEN `CLARA_AGENT_LLM_CONTEXT_TOKENS` configurada
- WHEN Clara declara su ventana de contexto
- THEN `modelContextWindowTokens` MUST ser el valor configurado
- AND Eva, Mora y Nora MUST seguir declarando su valor propio (o el default)

### Requirement: Agent Credential Override

`<AGENTE>_AGENT_LLM_API_KEY` y `<AGENTE>_AGENT_LLM_BASE_URL` MUST funcionar
como override opcional de credencial por agente, con fallback a
`WHATSAPP_AGENT_LLM_API_KEY` y `WHATSAPP_AGENT_LLM_BASE_URL` respectivamente.
Por default (sin overrides), los agentes SHALL compartir credenciales.

#### Scenario: Override de apiKey por agente
- GIVEN `NORA_AGENT_LLM_API_KEY` configurada
- WHEN Nora construye su provider
- THEN la credencial MUST ser la de `NORA_AGENT_LLM_API_KEY`
- AND los demás agentes MUST seguir usando la compartida

#### Scenario: Fallback de baseURL a la compartida
- GIVEN `MORA_AGENT_LLM_API_KEY` configurada y `MORA_AGENT_LLM_BASE_URL` ausente
- WHEN Mora construye su provider
- THEN `baseURL` MUST ser el de `WHATSAPP_AGENT_LLM_BASE_URL`
- AND `apiKey` MUST ser el de `MORA_AGENT_LLM_API_KEY`

### Requirement: Shared Model Config Module

La resolución del modelo MUST centralizarse en `src/lib/agent/model-config.ts`,
TypeScript puro (sin imports de Next.js, sin I/O, sin side effects en module
load), y los cuatro `agents/*/agent/model.ts` SHALL ser wrappers delgados que
conservan su API pública (`resolveModelConfig(env)`, `createDynamicModel()`)
sin duplicar lógica de resolución. La lectura de `process.env` MUST ser lazy:
dentro del evento `step.started` (o en cada llamada), nunca en module load.

#### Scenario: Lectura lazy entre llamadas
- GIVEN una env que cambia entre dos llamadas consecutivas
- WHEN el agente construye el modelo en cada llamada
- THEN cada llamada MUST reflejar la env vigente en ese momento
- AND el módulo MUST NOT haber capturado el valor al importarse

#### Scenario: Puro dentro del módulo, wrapper delgado fuera
- GIVEN `src/lib/agent/model-config.ts` y cualquier `agents/*/agent/model.ts`
- WHEN se inspeccionan
- THEN `model-config.ts` nombres `resolveAgentModelConfig(agentId, env)` que
  recibe el env por parámetro y no lee `process.env` por dentro
- AND cada wrapper delega con su `AgentId` sin duplicar precedencia ni
  normalización de prefijo

### Requirement: Clara Model Unification

`src/lib/admin/follow-up/draft-llm.ts` MUST resolver su modelo con la
precedencia de Clara:

```
CLARA_AGENT_LLM_MODEL → WHATSAPP_AGENT_LLM_MODEL → DEFAULT_AGENT_MODEL
```

usando las constantes compartidas del módulo central y eliminando su default
local (`DEFAULT_DRAFT_MODEL`). La semántica de degradación MUST mantenerse
intacta: si falta `apiKey` o `baseURL`, MUST devolver provider `null` y MUST
NOT tocar la red (fail-closed a plantilla).

#### Scenario: CLARA_AGENT_LLM_MODEL gobierna ambas rutas
- GIVEN `CLARA_AGENT_LLM_MODEL` configurada con un modelo A
- WHEN Clara conversa (vía `createDynamicModel('clara')`) y redacta borradores
  (vía `createDraftProviderFromEnv()`)
- THEN ambas rutas MUST resolver el modelo A

#### Scenario: Sin la variable de Clara, cae a la compartida
- GIVEN `CLARA_AGENT_LLM_MODEL` ausente y `WHATSAPP_AGENT_LLM_MODEL` configurada
- WHEN la redacción de borradores resuelve su modelo
- THEN el modelo MUST ser el de `WHATSAPP_AGENT_LLM_MODEL`

#### Scenario: Degradación fail-closed intacta
- GIVEN credenciales compartidas ausentes (apiKey o baseURL falta)
- WHEN `createDraftProviderFromEnv()` se construye
- THEN MUST devolver `null`
- AND el flujo MUST degradar a plantilla sin acceder a la red
