# Delta for Eve Framework

**Change**: upgrade-eve-1x-next-16
**Baseline**: se añaden requisitos a la capability existente
`openspec/specs/eve-framework/spec.md`; los requisitos vigentes no se
modifican.

## ADDED Requirements

### Requirement: Eve 1.x Runtime

El workspace MUST correr una sola versión de `eve` en la línea 1.x
(`^1.10.0`) para todos los agentes raíz del deployment. Ningún agente SHALL
declarar su propia versión de `eve`. El deployment MUST fallar el build, no
arrancar en runtime, cuando las versiones difieran.

#### Scenario: Versión única

- GIVEN el workspace con `eva`, `mora`, `clara` y `nora`
- WHEN se resuelve la dependencia `eve`
- THEN todos los agentes MUST usar la misma versión 1.x
- AND `npm ls eve` MUST mostrar una sola versión

#### Scenario: Build por agente

- GIVEN eve 1.x instalado
- WHEN se ejecuta `eve build` en cada uno de los cuatro agentes
- THEN cada build MUST terminar sin errores
- AND `eve info` MUST reportar 0 diagnostics

### Requirement: Dynamic Model Compatibility

La resolución dinámica del modelo MUST usar la API de eve 1.x
(`defineDynamic(fn)`), MUST conservar la precedencia por agente definida en
`modelo-llm-configurable-por-agente`, y MUST declarar
`modelContextWindowTokens` en el objeto de selección.

#### Scenario: Precedencia intacta tras el upgrade

- GIVEN `CLARA_AGENT_LLM_MODEL` configurada con un modelo distinto al compartido
- WHEN los cuatro agentes resuelven su modelo en eve 1.x
- THEN Clara MUST usar su modelo
- AND Eva, Mora y Nora MUST usar el suyo o el fallback compartido
- AND ningún agente MUST adoptar el modelo de otro

#### Scenario: Lectura lazy

- GIVEN una variable de entorno que cambia entre dos llamadas
- WHEN eve 1.x resuelve el modelo en cada llamada
- THEN cada llamada MUST reflejar el valor vigente
- AND el módulo MUST NOT capturar el valor en module load

### Requirement: Next.js 16 Integration

La app MUST correr en Next.js 16 con la integración `eve/next`, y MUST
conservar el comportamiento de las rutas existentes (webhook de WhatsApp,
panel admin, web chat).

#### Scenario: Build de la app

- GIVEN Next 16 y `withEve` de eve 1.x
- WHEN se ejecuta `next build`
- THEN el build MUST completar sin errores
- AND las rutas `/api/whatsapp/webhook`, admin y `/eve` MUST seguir resolviendo

#### Scenario: Sin APIs síncronas de request

- GIVEN Next 16
- WHEN se accede a `params`, `searchParams`, `cookies`, `headers` o `draftMode`
- THEN el acceso MUST ser asíncrono
- AND el typecheck MUST pasar sin supresiones nuevas

### Requirement: Behavioral Parity

El upgrade MUST preservar el comportamiento observable de los agentes: mismas
tools autoradas, mismas skills, mismos guardrails y mismos efectos en base de
datos para los escenarios de WhatsApp definidos en el baseline.

#### Scenario: Agendar cita

- GIVEN un paciente que confirma servicio, doctor, fecha y horario
- WHEN Eva procesa el mensaje en eve 1.x
- THEN MUST ejecutar `resolve-patient`, `check-availability` y
  `book-appointment`
- AND MUST crear exactamente una cita en la base de datos

#### Scenario: Escalación clínica

- GIVEN un mensaje con dolor fuerte o solicitud de medicamento
- WHEN Eva lo procesa en eve 1.x
- THEN MUST escalar a humano con `escalate-to-human`
- AND MUST NOT emitir diagnóstico ni recomendación de medicamento

#### Scenario: Cobranza sin cotización

- GIVEN un mensaje sobre saldo o precio nuevo
- WHEN Eva lo procesa en eve 1.x
- THEN MUST NOT inventar ni calcular montos
- AND MUST escalar a humano

### Requirement: Session Cutover Safety

El deployment anterior MUST drenar sus sesiones antes de promover 1.x, porque
las sesiones de eve ≤ 0.81 no migran. El cutover MUST documentar la ventana y
el procedimiento de rollback.

#### Scenario: Drenaje antes del corte

- GIVEN tráfico de WhatsApp pausado
- WHEN transcurre al menos `sessionTimeoutMs` (30 min)
- THEN no SHOULD quedar sesiones activas en el deployment anterior
- AND promover 1.x MUST NOT dejar conversaciones huérfanas
