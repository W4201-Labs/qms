# Plan de Desarrollo — Agnostic QMS (MVP Consolidado)

Plan maestro para construir el MVP del Sistema de Gestión de Calidad estándar-agnóstico.
Combina la solidez arquitectónica y los riesgos declarados de `PLAN.md` con la granularidad de sprints y los criterios de salida de `mvp-plan.md`.

Fuentes de verdad (si hay conflicto, ganan estas): `qm-spec.md`, `qm-schema.md`, `qm-code.md`, `agnostic-qms-blueprint.md`.

---

## 1. Objetivo del MVP

Un motor QMS multi-tenant donde **el estándar es dato, nunca código**. Un administrador importa un estándar (ISO 9001, 17025, 17043, políticas internas…) y el sistema funciona sin cambios de código.

**Prueba central del diseño (litmus test):** *si el motor necesita un estándar específico para compilar, no es agnóstico.* Ningún estándar es entrada de build. `engine/` no contiene literales de estándar, números de cláusula ni códigos de formato.

### Entregable MVP (alcance cerrado)

- Fundación multi-tenant + líneas opcionales + roles de 3 niveles (`manager`, `user`, `external`) con scoping.
- Mapa de procesos (estratégico / core / soporte / evaluación) con jerarquía padre-hijo.
- Importación de standard-packs (≥1 estándar); múltiples estándares por tenant, múltiples versiones pinneadas.
- Aplicabilidad + justificación + aprobación + revisión; mapeo requisito↔proceso.
- Biblioteca de documentos controlados: URL editable externa, subida de candidato, revisión/aprobación, PDF oficial, ciclo de vida completo, inmutabilidad post-efectiva.
- Controles + reglas data-first (interpretador de reglas + escape a función de código nombrada).
- Ciclos de auditoría + motor de readiness con closure guards.
- Evidencia/registros + formularios nativos.
- Audit trail append-only.
- Matriz de cobertura y dashboard con brechas y trabajo vencido.

### Compliance modes (modos internos) incluidos en MVP

- `manual_file` — cumplimiento vía evidencia subida.
- `manual_status` — cumplimiento vía estado declarado por un usuario con justificación.
- `native_form` — cumplimiento vía formulario nativo finalizado (snapshot).
- `justified_not_applicable` — N/A con justificación.

`calculated` y `external` quedan **declarados como reservados, no construidos** (adapter honesto: frontera nombrada, no implementada).

### Mapa operativo de alcance

| Dominio | Alcance MVP |
|---------|-------------|
| Tenancy y acceso | `orgId` en cada fila; roles `manager`, `user`, `external`; scoping por org/línea/proceso |
| Procesos | Líneas opcionales; mapa estratégico/core/soporte/evaluación; jerarquía padre-hijo |
| Estándares | Importador genérico `{standard, requirements[]}`; múltiples packs por tenant; versiones pinneadas; sin prosa con copyright en seeds |
| Aplicabilidad | Decisiones aplicable/no aplicable/parcial/scope seleccionado/reemplazado; justificación y aprobación donde aplique |
| Documentos | Tipos configurables; URL editable externa; candidato; revisión/aprobación; PDF oficial; versión efectiva inmutable |
| Controles | Reglas data-first; rule-builder mínimo; modos internos construidos; escape a función nombrada |
| Ciclos | Workflow configurable; evaluaciones; closure guards; snapshot congelado al cierre |
| Evidencia y formularios | Evidencia/registros ligados a requisitos, controles, hallazgos o ciclos; formularios nativos mínimos con snapshot |
| CAPA | Hallazgos; correction/corrective_action; owner/due/root-cause; verificación con aprobación de cierre |
| Readiness | Matriz de cobertura; readiness computado; dashboard; action center |
| Auditoría | Audit trail append-only para toda transición de estado |

### Fuera del MVP (declarado, no construido)

Adapter de datos operacionales; ejecución real de `calculated`/`external`; notificaciones email; auto-sugerencia de equivalencias; asistente de migración automático con UI completa; integración API de editores externos; revisión de dirección nativa; módulo completo de auditoría (programa/checklist); riesgos/objetivos/indicadores; firma electrónica formal; multi-idioma completo; workflows de quejas/apelaciones; revisores paralelos complejos; reglas de retención de registros configurables desde día 1.

---

## 2. Principios arquitectónicos (no negociables)

1. **`engine/` puro** — TypeScript sin framework. No importa Convex, React, Clerk, ni `fetch`. Nunca menciona ISO/números de cláusula/códigos. Determinístico, unit-testeable. Recibe datos como argumento, devuelve datos. Retorna resultados explícitos, no lanza errores para estados normales de negocio.
2. **`convex/` delgado** — auth + scoping por tenant + persistencia. Toda decisión de negocio (¿pasa el control? ¿cierra el ciclo? ¿es válido el applicability?) delega a `engine/`. Sin branching por estándar.
3. **Aislamiento duro** — cada fila lleva `orgId`; toda query filtra por `orgId` primero vía helper de auth compartido. Nunca confiar en `orgId` del cliente como fuente de verdad.
4. **Config-as-data** — estándares, cláusulas, controles, reglas, formularios, workflows son filas, nunca literales en `schema.ts`.
5. **Inmutabilidad** — documentos oficiales inmutables una vez efectivos; snapshots congelados en cierre de ciclo y finalización de formulario; audit trail nunca editable.
6. **Adapter honesto** — frontera nombrada, no construida. `calculated`/`external` encienden solo con adapter presente.
7. **Engine-first vertical** — cada dominio se completa verticalmente (engine → tests → schema → convex → UI) antes de pasar al siguiente.

---

## 3. Stack

- **Next.js + TypeScript** — UI web + API.
- **Convex** — DB, funciones backend, almacenamiento de archivos, tiempo real.
- **Clerk** — identidad multi-tenant: organizaciones, invitaciones, roles.
- **Convex storage** — versiones candidato, PDFs aprobados, evidencia, snapshots; descargas firmadas.
- **Vitest** — reglas de engine/dominio.
- **Playwright** — workflows críticos E2E.
- **pnpm** — gestor de paquetes único.
- Notificaciones in-app ahora; email diferido.

---

## 4. Estructura de carpetas objetivo

```
sistema_gestion/
├─ convex/        # backend: schema.ts (solo tablas genéricas), lib/auth.ts, lib/scope.ts, módulos por dominio
├─ src/           # Next.js: app/(auth), app/(app)/{dashboard,standards,coverage,documents,processes,controls,cycles,forms,findings,actions,admin}, components/{rule-builder,form-builder,form-render}
├─ engine/        # lógica pura agnóstica: controls/, cycles/, readiness/, documents/, requirements/, visibility/, forms/, types.ts
├─ seeds/         # workflow.default.json + standard.shape.md (SIN prosa ISO)
├─ docs/          # qm-spec, qm-schema, qm-code, qm-grill, qm-handoff
└─ tests/
```

Diferido, **no crear** en MVP: `adapter/`, `convex/email.ts`, `convex/risks.ts`, `convex/managementReview.ts`, `convex/audits.ts` (módulo completo).

---

## 5. Fases de construcción (5 fases entregables)

Sigue el build order de `qm-code.md`, agrupado en fases. Detalle iteración por iteración en `C_workflow.md`; criterios de aceptación en `C_target.md`.

### Fase 0 — Fundación
Scaffold Next.js + Convex + Clerk. `convex/schema.ts` (todas las tablas genéricas, índice `by_org` en cada una). `lib/auth.ts` (Clerk → `{orgId, user, role}`) y `lib/scope.ts`. Wiring de organizaciones Clerk. Setup Vitest + Playwright. Seed de default workflow.

### Fase 1 — Tenancy & estándares
`organizations.ts` (org/line/process/user/userProcess). `standards.ts` + `import.ts` (importación forma genérica `{standard, requirements[]}`). Árbol de requisitos + UI. `applicability.ts` (decidir/justificar/aprobar/revisar) con audit entry. `requirementEquivalences` CRUD.

### Fase 2 — Documentos controlados
`documents.ts` + versiones. `engine/documents/lifecycle.ts` (transiciones fijas). Flujo candidato→oficial (subida, revisión, aprobación, PDF inmutable). Enlaces tipados documento↔requisito. Segregación preparer ≠ approver. Bloqueo de mutación de versión effective.

### Fase 3 — Controles & ciclos
`engine/controls` (evaluateControl, ruleInterpreter, ruleFunctions). `controls.ts` + `controlRequirements`. Rule-builder UI. `workflows` + `auditCycles`. `engine/cycles` (evaluateCycle, closureGuards, workflow). `evaluations.ts`. Snapshots en cierre. Compliance modes internos cableados.

### Fase 4 — Readiness, evidencia, CAPA, cierre
`engine/readiness` (coverageStatus, readinessEngine). `readiness.ts` + matriz de cobertura + dashboard. `records`, `evidence`, `forms` + formRecords, `findings` + actions. `audit.ts` (trail). `notifications.ts`. `migration.ts` limitado a diff de versiones de pack + pinning de mapeos existentes; sin asistente automático ni UI wizard. Pase final de visibilidad/scoping por rol en todas las queries. Hardening de invariantes. Release candidate.

---

## 6. Orden de construcción recomendado (13 hitos granulares)

1. Foundation: Next.js, TypeScript, Convex, Clerk, tests y estructura de carpetas.
2. Schema, auth y tenancy.
3. Organizaciones, líneas, procesos, usuarios y user-process scoping.
4. Standard packs, requirements, importador y requirement tree.
5. Applicability y requirement equivalences.
6. Document control y lifecycle.
7. Controls, rule interpreter y control evaluations.
8. Audit cycles, workflow transitions, closure guards y snapshots.
9. Coverage/readiness engine.
10. Evidence, records y native forms.
11. Findings, actions y verification.
12. Dashboard, coverage matrix y action center.
13. Permissions hardening, tests E2E y release candidate.

---

## 7. Sprints sugeridos (9 sprints que agrupan los 13 hitos)

### Sprint 1 — Foundation
- Crear app Next.js + TypeScript.
- Configurar Convex.
- Configurar Clerk (organizations enabled).
- Configurar Vitest y Playwright.
- Crear estructura: `convex/`, `src/`, `engine/`, `seeds/`, `tests/`.
- Seed default workflow (`workflow.default.json`).

### Sprint 2 — Tenant y procesos
- Implementar `convex/schema.ts` (todas las tablas genéricas con índice `by_org`).
- Implementar `convex/lib/auth.ts` y `convex/lib/scope.ts`.
- Crear orgs, lines, processes, users y userProcesses.
- Validar roles `manager`, `user`, `external`.
- UI mínima de administración.

### Sprint 3 — Standards y applicability
- Implementar `standardPacks` (versionados).
- Implementar `requirements` con parent tree.
- Implementar importador genérico `{standard, requirements[]}`.
- Implementar `requirementEquivalences`.
- Implementar `requirementApplicability` con justificación y aprobación para decisiones no simples.
- UI de import y browse (árbol de requisitos).
- Audit trail para cambios de aplicabilidad.

### Sprint 4 — Document control
- Implementar `documents` y `documentVersions`.
- Implementar `engine/documents/lifecycle.ts` (máquina de estados fija).
- Implementar `documentRequirementLinks` tipados.
- Candidate upload, review, approval, official PDF.
- Enforce preparer ≠ approver.
- Bloquear mutación de official effective version.
- UI biblioteca, versiones y workflow de aprobación.

### Sprint 5 — Controls y reglas
- Implementar `engine/controls/ruleInterpreter.ts` (DSL all/any/eq/gte/lte/exists/empty).
- Implementar `engine/controls/evaluateControl.ts`.
- Implementar `engine/controls/ruleFunctions/index.ts` (registro casi vacío).
- Implementar `controls`, `controlRequirements`, `controlEvaluations`.
- Compliance modes internos: `manual_file`, `manual_status`, `native_form`, `justified_not_applicable`.
- Crear UI mínima de rule builder.

### Sprint 6 — Audit cycles
- Implementar `workflows` con seed default (open → in progress → closed + reopen con razón).
- Implementar `engine/cycles/workflow.ts` (transición contra config).
- Implementar `engine/cycles/closureGuards.ts`.
- Implementar `engine/cycles/evaluateCycle.ts`.
- Implementar `auditCycles`, `evaluations.ts`, `snapshots.ts` (JSON congelado en cierre).
- Crear UI de abrir, evaluar, cerrar (cada transición valida bloqueantes + escribe audit).

### Sprint 7 — Coverage y readiness
- Implementar `engine/readiness/coverageStatus.ts` (por requisito: covered/partial/uncovered/stale/blocked/na).
- Implementar `engine/readiness/readinessEngine.ts` (readiness por scope: pass/warning/blocker/na).
- Implementar queries Convex de readiness.
- Crear coverage matrix (cláusula → elementos mapeados + status).
- Crear dashboard MVP (readiness, cobertura por estándar/proceso, acciones vencidas, hallazgos abiertos, docs pendientes, docs/evidencia por expirar, auditorías próximas).

### Sprint 8 — Evidence, forms y CAPA
- Implementar `evidence` con status (pending/submitted/accepted/rejected/replaced/withdrawn/expired) ligada a lo que soporta; crítica con owner/due/retención.
- Implementar `records` (distintos de evidence: desde template de documento, form nativo, o subida).
- Implementar `engine/forms/validateFormData.ts` + `forms` + `formRecords` con finalize y snapshot.
- Implementar `findings` (nonconformity/observation/opportunity/complaint) + `actions` (correction/corrective_action con owner/due/root-cause) + verificación con aprobación de cierre.
- Crear UI form-builder y form-render mínimos.
- Action center lista todo el trabajo pendiente.
- Acciones vencidas integradas en dashboard y readiness.

### Sprint 9 — Hardening y release candidate
- Revisar `engine/visibility/resolveAccess.ts` aplicado en TODAS las queries Convex.
- Revisar aislamiento multi-tenant (cross-tenant test).
- Revisar scoping por proceso/línea.
- Revisar audit trail append-only.
- Revisar que no haya branching por estándar.
- Crear Playwright flows críticos.
- Crear seed demo copyright-safe.
- Criterio de salida del MVP (ver §8).

---

## 8. Criterio de salida del MVP (release gate)

El MVP está listo cuando una organización nueva puede ejecutar este flujo completo end-to-end:

1. Crear línea y procesos.
2. Invitar/asignar usuarios (manager, user, external).
3. Importar un standard pack genérico (≥1 estándar; segundo estándar distinto funciona sin cambios de código).
4. Definir aplicabilidad con justificación y aprobación donde aplique.
5. Crear documentos y aprobar versión oficial (preparer ≠ approver).
6. Crear controles asociados a requisitos (con regla data-first editable sin deploy).
7. Subir evidencia o finalizar form nativo (con snapshot).
8. Crear ciclo de auditoría.
9. Evaluar controles dentro del ciclo.
10. Cerrar ciclo con snapshot (bloqueado si control crítico bloqueante falla).
11. Ver readiness, gaps, cobertura (computada, no conteo crudo) y action center.
12. Consultar audit trail (append-only, nunca editable).

**Prueba maestra de agnosticismo (bloqueante de release):**
- `engine/` no contiene ningún literal de estándar (grep automático limpio: sin "ISO", números de cláusula, códigos de formato).
- Dos estándares estructuralmente distintos funcionan end-to-end sin ninguna diferencia de código.
- Un estándar revisado se importa como nueva versión de pack → 0 cambios de código; mapeos viejos quedan pinneados.

---

## 9. Estrategia de testing

- **Engine primero**: cada módulo de `engine/` con unit tests Vitest antes de cablearlo a Convex. El engine es lo que hace al producto agnóstico — se prueba en aislamiento con datos planos.
- **Reglas críticas de dominio**: interpretador de reglas (all/any/eq/gte/lte/exists/empty), guards de cierre, lifecycle de documentos, resolución de aplicabilidad, status de cobertura.
- **Workflows E2E con Playwright**: importar pack → decidir aplicabilidad → crear documento → aprobar → evaluar control → cerrar ciclo → ver readiness.
- **Prueba de agnosticismo**: test que verifica que `engine/` no contiene literales de estándar y que dos packs distintos producen comportamiento correcto sin cambios de código.

---

## 10. Riesgos & mitigaciones

| Riesgo | Mitigación |
|--------|-----------|
| Fuga de lógica de estándar al engine | Test automático que grep-ea números de cláusula/ISO en `engine/`; revisión de PR estricta; CI falla el PR |
| Fuga de tenant (cross-org) | Helper `auth.ts` obligatorio; ninguna query sin filtro `orgId`; test de aislamiento; ignorar `orgId` del cliente |
| Prosa ISO con copyright en seeds | Seeds solo números/títulos/estructura; prosa la entra la org licenciada in-app |
| Sobre-ingeniería de features diferidas | Frontera del adapter nombrada pero no construida; tablas reservadas no creadas; fuera-de-MVP declarado explícitamente |
| Complejidad del motor de reglas | Data-rules cubren ~90%; escape a función de código nombrada solo para lo raro; ruleFunctions arranca casi vacío |
| Mutación de documentos efectivos | Tests de inmutabilidad en CI; transición blocked en lifecycle.ts; sin excepción silenciosa |
| Pérdida de historia de auditoría | Audit trail append-only, ningún update/delete; tests verifican inmutabilidad |
| `orgId` del cliente tomado como autoridad | `auth.ts` siempre lo recalcula desde Clerk; cliente nunca pasa; tests de aislamiento cross-tenant |
| Retraso en evidencia/forms/CAPA | Aplicar mecanismo de recorte de §12 sin tocar invariantes no negociables |

---

## 11. Decisiones abiertas con defaults

Resolver con stakeholder antes del sprint afectado. Si no hay decisión explícita, usar el default para no bloquear avance.

| Decisión | Sprint afectado | Opciones | Default MVP |
|----------|-----------------|----------|-------------|
| Idioma inicial | Sprint 1 | Inglés / español / bilingüe | Español, con textos aislados para futura localización |
| Contenido de pack | Sprint 3 | Solo números/títulos/estructura vs paráfrasis internas | Solo números/títulos/estructura; nunca prosa con copyright |
| Códigos de documento | Sprint 4 | Configurables desde día 1 vs hardcode inicial | Configurables desde día 1 |
| Semántica de aprobación | Sprint 4 / Sprint 6 | Firma electrónica formal vs evento autenticado | Evento autenticado con actor, timestamp y metadata |
| Revisores paralelos | Sprint 4 | Sí / no | No; un approver por versión |
| Usuarios externos | Sprint 2 / Sprint 9 | Incluidos con visibilidad restringida / diferidos | Incluidos con acceso solo a contenido publicado y scope explícito |
| Retención de registros | Sprint 8 | Configurable / fija | Fija en MVP; configurable post-MVP |

---

## 12. Mecanismo de recorte

Si el proyecto se retrasa más de un sprint, recortar en este orden para preservar el release gate sin romper el diseño agnóstico:

1. **Dashboard:** reducir widgets a readiness, gaps y acciones vencidas; quitar auditorías próximas y evidencia por expirar.
2. **Form-builder:** reducir a text/date/checkbox; quitar table y dropdown avanzado.
3. **CAPA:** mantener hallazgos y acciones, pero permitir cierre manual; diferir verificación formal si hace falta.
4. **Migración:** mover fuera del MVP salvo diff + pinning mínimo si ya está implementado.
5. **Notificaciones in-app:** limitar a cambios de estado de documento y ciclo; quitar reminders.
6. **No recortar:** pureza de `engine/`, `orgId` en cada fila, scoping por tenant, audit trail append-only, inmutabilidad, prueba de agnosticismo.

---

## 13. Convenciones transversales

- **Commits:** `feat|fix|test|chore(scope): descripción`. Un dominio por rama.
- **Branching:** una rama por iteración; PR con tests + guardas continuas verdes.
- **Naming:** `engine/<dominio>/<funcion>.ts`; `convex/<dominio>.ts`; nunca nombres de estándar en path.
- **Tipos compartidos:** `engine/types.ts` es la única fuente de tipos de dominio; `convex/schema.ts` no contiene literales de estándar.
- **Audit trail:** cualquier mutación de estado de una fila la escribe, con `actorId`, `orgId`, `before`, `after`, `timestamp`, `reason` opcional.
