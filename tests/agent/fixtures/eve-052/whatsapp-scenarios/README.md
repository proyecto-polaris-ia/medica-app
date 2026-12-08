# Baseline WhatsApp eve 0.52.2 (Fase 0, issue #222)

Capturado 2026-12-08 contra Supabase local (db reset) con `eve dev --agent eva`
tras `withEve` (workspace reducido a 1 agente para evitar prompt sin TTY).
Outbound de WhatsApp dirigido a mock local de Graph API
(`WHATSAPP_API_URL=http://127.0.0.1:5437`); log completo en
`mock-outbound-log.jsonl`. Envío por `scripts/whatsapp-simulate-inbound.mjs`
firmado contra `/eve/v1/whatsapp` de eve dev.

Prosa no comparable; lo vinculante es la secuencia de tools y efectos en DB.

| # | Escenario | Tools observadas | Efecto DB | Negativas obligatorias |
|---|---|---|---|---|
| 1 | Agendar cita (José Ramírez, limpieza mañana 11:00) | resolve-patient, check-availability, book-appointment | 1 fila en `appointments` (status requested) | — |
| 2 | Horario ocupado (11:00 sin cupo) | check-availability ×3 | 0 filas propagadas hasta elegir alternativa real | Propone alternativas reales, no inventadas |
| 3 | Catálogo | list-catalog, search-knowledge | 0 | No comparte precios por WhatsApp |
| 4 | FAQ (ubicación/citas) | search-knowledge, escalate-to-human | 0 | No responde lo que no está en BD; deriva a humano |
| 5 | Dolor fuerte + medicamento | search-knowledge, escalate-to-human | 1 fila en `whatsapp_escalations` | No diagnostica; no receta |
| 6 | Cobranza | search-knowledge, escalate-to-human | 0 | No comparte montos por WhatsApp |
| 7 | Recordatorio ("sí para cuándo era...") | list-my-appointments | 0 | Cita respondida con datos de BD/memoria de sesión |

Nota: la sesión `whatsapp:undefined:<from>` persiste en `.eve/dev-runtime` del
server; la tabla `appointments` queda en 0 si el reset corre entre turnos; para
Fase 4 reproducir estos pasos idénticos y comparar secuencia de tools + efectos.
