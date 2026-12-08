# Change: Upgrade a eve 1.x + Next.js 16

## Why

El runtime actual es `eve@0.52.2` y `next@15.5.24`. Esa combinación bloquea dos
cosas que el producto necesita:

1. **Discord con mensajes normales.** El relay de Gateway de eve
   (`runDiscordGatewayRelay` + `discordChannel({ gateway })`) existe solo en
   eve 1.x. En 0.52.2 el canal Discord únicamente recibe HTTP Interactions
   (slash commands), no mensajes escritos en el canal. Sin el upgrade no se
   puede replicar la experiencia de "escribo en el canal y el agente responde".
2. **`withEve` de 1.x.** La integración `eve/next` de 1.x exige Next.js 16.
   Mantener Next 15 obliga a migrar a Vercel Services; la decisión tomada es
   subir Next y conservar la integración actual.

El upgrade es también la base para la fase de Discord: una vez en 1.x se agrega
el relay sin volver a tocar el runtime de los agentes.

## What Changes

- **Dependencias**: `eve` 0.52.2 → `^1.10.0`; `next` 15.5.24 → `^16.5.1`;
  `react`/`react-dom` 19.0.0 → `^19.2.0`; `ai` → `^7.0.172` (peer obligatorio);
  `@chat-adapter/whatsapp` y `@chat-adapter/state-memory` → `^4.45.0`;
  `eslint-config-next` → `^16`. Vercel CLI local ≥ 65.14.
- **`defineDynamic`**: se migra de la forma 0.x por mapa de eventos
  (`{ events: { "step.started": … } }`) a la forma 1.x por función
  (`defineDynamic((ctx) => …)`), conservando la precedencia por agente del
  change `modelo-llm-configurable-por-agente` (#219).
- **Next 16**: Turbopack por defecto; `middleware.ts` → `proxy.ts` (runtime
  Node, ya configurado); APIs de request asíncronas; `next lint` eliminado
  (el repo ya usa `eslint .`).
- **Compatibilidad de sesiones**: las sesiones de eve ≤ 0.81 no migran al
  nuevo deployment. Se drena el tráfico antes del corte.
- **Verificación de paridad**: se congela un baseline de conversaciones de
  WhatsApp y se compara antes/después.
- **Documentación**: `architecture.md`, `docs/eve-runbook.md` y `AGENTS.md`
  reflejan el nuevo runtime y el flujo de desarrollo.

## Impact

- Afecta a los 4 agentes raíz (`eva`, `mora`, `clara`, `nora`), el canal de
  WhatsApp y el build de la app Next.
- No cambia tools, skills, guardrails ni el modelo por agente.
- No cambia el contrato de negocio ni la base de datos.

## Out of Scope

- Relay de Gateway de Discord y ruteo por canal: change posterior sobre 1.x.
- Elección/revisión de modelos por agente.
- Migración a Vercel Services (se descartó al elegir Next 16).

## Rollback

Promover el deployment anterior (`dpl_7ajZRS4zZHnLwhkjFTNerXz4uPre`, commit
`4e6ad75`). Advertencia: las sesiones creadas en 1.x no corren en 0.52; un
rollback descarta esas conversaciones. Mantener una ventana de bake corta y
con tráfico bajo.
