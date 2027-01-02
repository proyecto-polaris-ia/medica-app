# Design: Upgrade a eve 1.x + Next.js 16

## Contexto verificado

| Dato | Valor |
|---|---|
| eve instalado | 0.52.2 |
| eve más reciente | 1.10.0 |
| `eve/next` con `withEve` en 1.x | requiere Next 16 |
| `next` disponible | 16.5.1 |
| `ai` peer obligatorio de eve 1.10 | `^7.0.172` |
| Node | 24.x (cumple `>=24`) |
| `eve` local en `agents/*/node_modules` | no existe; una sola versión por deployment |
| Consumidores propios de eventos v26 | 0 (sin hooks ni streams propios) |
| `revalidateTag`, `images.*`, rutas paralelas, runtime config | no se usan |

## Decisiones

### D1 — Integración: Next 16 con `withEve` en `next.config`

Decisión del usuario (Opción B). Se mantiene `withEve` de `eve/next` y se sube
Next a 16. Se descarta migrar a Vercel Services para evitar dos cambios de
topología simultáneos.

Consecuencia: el dev local sigue con `next dev`, y el build pasa a Turbopack
por defecto.

### D2 — Versiones

- `eve`: `^1.10.0` (única versión en todo el workspace).
- `next`: `^16.5.1`; `react`/`react-dom`: `^19.2.0`; `@types/react*` acordes.
- `ai`: `^7.0.172` (peer obligatorio).
- `@chat-adapter/*`: `^4.45.0` (requiere `chat` ≥ 4.42).
- `eslint-config-next`: `^16`.
- Vercel CLI local: ≥ 65.14 (lo exige `withEve` 1.x para schedules).

Node 24 y TypeScript 5.6 ya cumplen los mínimos.

### D3 — Migración de `defineDynamic`

En 1.x `defineDynamic` deja de aceptar el mapa de eventos y pasa a ser una
función que resuelve el valor en runtime:

```ts
// 0.x
defineDynamic({ events: { "step.started": () => ({ model, modelContextWindowTokens }) } })
// 1.x
defineDynamic((ctx) => ({ model: provider(modelName), modelContextWindowTokens }))
```

Se preserva la resolución por agente (precedencia
`<AGENTE>_AGENT_LLM_* → WHATSAPP_AGENT_LLM_* → default`) y la lectura lazy de
`process.env` en cada llamada. `modelContextWindowTokens` viaja en el objeto de
selección, como documenta 1.x.

### D4 — Turbopack

Next 16 usa Turbopack en `dev` y `build`. Si `withEve` inyecta configuración
webpack que haga fallar el build, la salida documentada es `next build --webpack`
para producción, manteniendo Turbopack en desarrollo. Se decide con evidencia
del primer build, no por anticipación.

### D5 — `middleware` → `proxy`

El repo ya declara `runtime: 'nodejs'` en `middleware.ts`, así que la migración
es mecánica: renombrar archivo a `proxy.ts`, export `middleware` → `proxy`.
El runtime Edge no aplica (Vercel Services no lo soporta y aquí no se usa).

### D6 — APIs asíncronas de request

Next 16 elimina el acceso síncrono a `params`, `searchParams`, `cookies`,
`headers` y `draftMode`. El repo ya usa `params: Promise<…>` en las rutas
dinámicas revisadas; el resto se corrige con el codemod
`next-async-request-api` y el typechecker.

### D7 — `next lint`

`next build` deja de lintar y `next lint` desaparece. El repo ya tiene
`"lint": "eslint ."`, así que el CI debe ejecutar lint por separado; no se
pierde cobertura, se deja de depender del build.

### D8 — Continuidad de sesiones

Las sesiones de eve ≤ 0.81 nunca migran. Antes de promover 1.x:

1. Pausar el tráfico de WhatsApp.
2. Esperar ≥ `sessionTimeoutMs` (30 min) o cerrar sesiones.
3. Promover.

Los canales Discord aún no están configurados, así que no hay sesiones que
drenar ahí.

### D9 — Baseline y paridad

La prosa del LLM no es determinista. La comparación antes/después es por:

- secuencia de tools por escenario,
- efectos en base de datos,
- negativas y escalaciones obligatorias,
- tools autoradas y skills por agente (no el total, porque 1.0 agrega
  herramientas built-in como `edit_file`).

## Riesgos

| Riesgo | Mitigación |
|---|---|
| `withEve` 1.x + Turbopack falla por webpack inyectado | Fallback documentado `next build --webpack` (D4) |
| `defineDynamic` migrado compila pero falla en runtime | Test de resolución por agente + smoke real |
| Sesiones viejas huérfanas | Drenaje D8 |
| Regresión en WhatsApp, único canal en producción | Baseline D9 + preview + smoke |
| Next 16 rompe rutas admin | Codemod + typecheck + e2e Playwright existente |
| Rollback pierde sesiones nuevas | Ventana de bake corta y tráfico bajo |

## Verificación

Ver `tasks.md` y la matriz antes/después del issue de ejecución.
