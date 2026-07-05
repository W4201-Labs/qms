# Targets & Hitos — Agnostic QMS (MVP Consolidado)

Metas medibles con criterios de aceptación. Combina la estructura de hitos con KPIs medibles de `TARGETS.md` con la granularidad de "Entregables + Done when" de `mvp-targets.md`.

Complementa `C_plan.md` (qué/por qué) y `C_workflow.md` (cómo).

## Convenciones de "hecho"

- Cada hito = fase entregable.
- Sub-targets/entregables = unidades auditables dentro del hito.
- **"Hecho"** = todos los criterios de aceptación verdes + tests + typecheck + guardas continuas pasan.
- Gestor de paquetes: **pnpm**.

---

## Invariantes obligatorias (vigentes desde M0)

- [ ] Cada registro pertenece a un tenant (`orgId`).
- [ ] Documentos oficiales inmutables una vez aprobados y efectivos.
- [ ] Links editables externos nunca son archivos oficiales controlados.
- [ ] No-/parcial-aplicabilidad exige justificación y aprobación.
- [ ] Cobertura traza a procesos y evidencia, no solo a documentos.
- [ ] Un proceso Y un documento pueden satisfacer requisitos de múltiples estándares.
- [ ] Una línea puede tener aplicabilidad/evidencia/owners locales.
- [ ] Cada transición de estado escribe evento de audit trail.
- [ ] External ve solo archivos y evidencia publicados explícitamente.
- [ ] `orgId` del cliente nunca es autoridad (siempre recalculado por `auth.ts`).
- [ ] Audit trail es append-only (ningún update/delete permitido).
- [ ] Snapshots de cierre de ciclo y form son inmutables.

---

## M0 — Fundación (Skeleton operativo)

**Meta:** scaffold ejecutándose; auth y aislamiento de tenant desde el primer commit.

### Entregables
- Next.js app corre localmente.
- Convex conectado.
- Clerk configurado con organizations.
- Vitest configurado (al menos 1 test smoke).
- Playwright configurado.
- Carpetas base creadas: `convex/`, `src/`, `engine/`, `seeds/`, `tests/`.
- `seeds/workflow.default.json` seedeado.

### Aceptación (Done when)
- [ ] Next.js + Convex + Clerk arrancan en local; la app muestra dashboard vacío por organización.
- [ ] `convex/schema.ts` con todas las tablas genéricas de `qm-schema.md`; cada una con índice `by_org`.
- [ ] Ninguna tabla contiene literal de estándar.
- [ ] `lib/auth.ts` resuelve `{orgId, user, role}` desde Clerk; rechaza sin identidad; ignora `orgId` del cliente.
- [ ] Vitest y Playwright configurados y corriendo (al menos 1 test smoke cada uno).
- [ ] Typecheck pasa.
- [ ] `pnpm test` pasa.
- [ ] Guarda: query sin `orgId` no compila/no existe.

**KPI:** 0 literales de estándar en `engine/` y `schema.ts` (grep limpio desde día 1); Vitest smoke pasa en < 10 segundos; typecheck cero errores.

**Dependencia:** ninguna.

---

## M1 — Tenancy & estándares

**Meta:** un tenant importa un estándar y decide aplicabilidad, sin cambios de código.

### Entregables
- `organizations`, `lines`, `processes`, `users`, `userProcesses`.
- Auth helper Clerk → org/user/role.
- Scope helper por org, línea y proceso.
- `standardPacks` (versionados), `requirements` con parent tree.
- `requirementEquivalences`.
- Importador genérico `{standard, requirements[]}`.
- `requirementApplicability` con justificación y aprobación.
- Requirement tree UI.

### Aceptación (Done when)
- [ ] Crear org, líneas (opcional), procesos, usuarios; asignar scope proceso/línea.
- [ ] Un manager ve su org o su línea.
- [ ] Un user solo ve procesos asignados.
- [ ] Un external no ve drafts ni config.
- [ ] Todas las queries filtran por `orgId`.
- [ ] Importar standard-pack vía forma genérica `{standard, requirements[]}`; ≥1 estándar real cargado (solo números/títulos/estructura, copyright-safe).
- [ ] Segundo estándar distinto importado en el mismo tenant sin tocar código.
- [ ] Árbol de requisitos renderiza jerarquía anidada (7 → 7.5 → 7.5.1) con rollups.
- [ ] Decisión de aplicabilidad por org/línea/proceso: `applicable` / `not_applicable` / `partial` / `selected_scope` / `replaced`.
- [ ] Decisión no-/parcial exige justificación + aprobador + fecha + scope + fecha de revisión, y escribe audit entry.
- [ ] Solo requisitos `applicable` cuentan para coverage; `not_applicable` no cuenta.

**KPI:** tiempo de importar un estándar nuevo = minutos; **0 líneas de código** por estándar importado.

**Dependencia:** M0.

---

## M2 — Documentos controlados

**Meta:** documento recorre ciclo de vida completo; oficial inmutable.

### Entregables
- `documents`, `documentVersions`, `documentRequirementLinks` tipados.
- `engine/documents/lifecycle.ts` (máquina de estados fija).
- Candidate upload.
- Review/approval flow (approve / reject / request changes).
- Official PDF inmutable.
- Effective version inmutable.

### Aceptación (Done when)
- [ ] Crear documento con `docType` configurable + URL editable externa.
- [ ] Subir versión candidato → revisar (approve / reject / request changes) → aprobar → adjuntar PDF oficial.
- [ ] Ciclo de vida fijo: `draft → under_review → (changes_requested) → approved → effective → under_revision → superseded → obsolete → withdrawn → archived`.
- [ ] Documento efectivo es inmutable (intento de mutación rechazado por engine y por Convex).
- [ ] Enforce preparer ≠ approver.
- [ ] Enlaces tipados documento↔requisito (`covers` / `partially_covers` / `supports` / `evidences` / `verifies` / `monitors` / `replaces` / `justifies_na`).
- [ ] Un documento mapea a requisitos de múltiples estándares.
- [ ] Cada transición escribe audit trail.
- [ ] External solo puede descargar official published/effective files.
- [ ] Links editables externos nunca son archivos oficiales controlados.

**KPI:** **100%** de transiciones de estado con entrada en audit trail.

**Dependencia:** M1.

---

## M3 — Controles & ciclos

**Meta:** controles con reglas data-first evaluados dentro de un ciclo que se cierra por readiness.

### Entregables
- `controls`, `controlRequirements`, `controlEvaluations`.
- `engine/controls/ruleInterpreter.ts` (DSL all/any/eq/gte/lte/exists/empty).
- `engine/controls/evaluateControl.ts`.
- `engine/controls/ruleFunctions/index.ts` (registro nombre→función, casi vacío).
- Rule builder MVP.
- `workflows`, `auditCycles`, `snapshots`.
- `engine/cycles/workflow.ts`, `engine/cycles/closureGuards.ts`, `engine/cycles/evaluateCycle.ts`.
- Compliance modes internos: `manual_file`, `manual_status`, `native_form`, `justified_not_applicable`.

### Aceptación (Done when)
- [ ] Definir control: `code` / `name` / `phase` / `criticality` / `blocksClosure` / `allowsNA` / `allowsJustification` / `complianceMode` / `evaluationRule`.
- [ ] Modos construidos: `manual_file`, `manual_status`, `native_form`, `justified_not_applicable`. (`calculated`/`external` reservados, no construidos.)
- [ ] Rule-builder UI crea regla JSON (field/op/value, all/any) editable sin deploy.
- [ ] Interpretador soporta `eq` / `gte` / `lte` / `exists` / `empty` / `all` / `any`.
- [ ] Escape a función de código nombrada disponible (registro casi vacío).
- [ ] `controlRequirements` liga control a cláusulas (muchos-a-muchos).
- [ ] Workflow default seedeado (`open → in progress → closed` + reopen con razón).
- [ ] `auditCycle`: abrir → evaluar controles → cerrar.
- [ ] Se puede crear ciclo por org, línea o proceso.
- [ ] Se pueden evaluar controles dentro del ciclo.
- [ ] Cierre bloqueado si control crítico bloqueante falla (closure guard).
- [ ] Al cerrar: snapshot congelado de todas las evaluaciones + refs de evidencia; `frozen=true`.
- [ ] Reopen requiere razón.
- [ ] División definición/evaluación: definición permanente, evaluación por ciclo.
- [ ] Cierre y reopen escriben audit trail.

**KPI:** cerrar ciclo con control crítico fallando = **imposible** (test verde).

**Dependencia:** M2.

---

## M4 — Readiness, cobertura & dashboard

**Meta:** readiness computado y visible; dashboard muestra brechas y trabajo vencido.

### Entregables
- `engine/readiness/coverageStatus.ts` (por requirement).
- `engine/readiness/readinessEngine.ts` (por scope).
- `convex/readiness.ts` (queries).
- Coverage matrix.
- Executive dashboard.
- Process workspace.
- Standard coverage matrix.
- Document-control workspace.
- Action center.

### Aceptación (Done when)
- [ ] Status de cobertura por requisito computado (no conteo crudo): `covered` / `partially_covered` / `uncovered` / `not_applicable` / `needs_review` / `stale_evidence` / `blocked_by_overdue_action`.
- [ ] Requisito *covered* solo si elementos mapeados están vigentes, aprobados/efectivos donde se requiere, con evidencia reciente cuando hay recurrencia.
- [ ] Requisito sin links aparece `uncovered`.
- [ ] Requisito con documento effective y controles pass aparece `covered`.
- [ ] Evidence vencida puede producir `stale_evidence`.
- [ ] Acciones vencidas pueden producir `blocked_by_overdue_action`.
- [ ] Resultados de regla en 3 niveles: `pass` / `warning` / `blocker` (+ `not_applicable`).
- [ ] Coverage se calcula, no se guarda como conteo manual.
- [ ] Matriz de cobertura: cláusula → elementos mapeados + status.
- [ ] Dashboard ejecutivo: readiness, cobertura por estándar/proceso, acciones vencidas, hallazgos abiertos, docs pendientes de aprobación, docs/evidencia por expirar, auditorías próximas.
- [ ] Readiness configurable por pack / tenant / línea / proceso / tipo de workflow.
- [ ] Manager ve readiness general y coverage por standard/process.
- [ ] User ve solo su scope.
- [ ] External solo ve published artifacts.

**KPI:** readiness computado en < 2 segundos para tenant con < 500 requisitos; dashboard refleja cambio de estado de control/documento en < 3 segundos (Convex reactivo, sin recálculo manual).

**Dependencia:** M3.

---

## M5 — Evidencia, CAPA & soporte

**Meta:** evidencia/registros, formularios nativos, hallazgos/acciones, audit trail, notificaciones.

### Entregables
- `evidence` con status (`pending` / `submitted` / `accepted` / `rejected` / `replaced` / `withdrawn` / `expired`).
- `records` (distintos de evidence) desde template de documento, form nativo, o subida.
- `forms` + `formRecords` con form-builder (text/date/dropdown/checkbox/table) y render genérico.
- `engine/forms/validateFormData.ts` con finalize y snapshot.
- `findings` (`nonconformity` / `observation` / `opportunity` / `complaint`) contra control/requisito/documento/ciclo.
- `actions` (`correction` / `corrective_action`) con `owner` / `due` / `root-cause` → verificación con aprobación de cierre.
- `auditTrail` append-only.
- Notificaciones in-app event-driven.
- Action center.

### Aceptación (Done when)
- [ ] Records desde template de documento, form nativo o subida.
- [ ] Evidence con status, ligada a lo que soporta; crítica con `owner` / `due` / `retention`.
- [ ] Se puede subir evidencia contra requirement, control, finding, CAPA o cycle.
- [ ] Form-builder define campos (text/date/dropdown/checkbox/table); render genérico; nuevo form = 0 código.
- [ ] Al finalizar form: snapshot JSON congelado (edits posteriores no reescriben historia).
- [ ] `native_form` puede probar un control.
- [ ] Finding contra control/requisito/documento/ciclo → actions con owner/due/root-cause → verificación con aprobación de cierre.
- [ ] Audit trail append-only, nunca editable, en toda acción que cambia estado.
- [ ] Notificaciones in-app event-driven (email diferido).
- [ ] Action center lista todo el trabajo pendiente.
- [ ] Acciones vencidas aparecen en dashboard.
- [ ] Cambios de estado (findings, actions, verification) escriben audit trail.

**KPI:** audit trail nunca sufre update/delete (test verde); action center muestra 100% de items asignados al usuario.

**Dependencia:** M4.

---

## M6 — Migración & visibilidad (cierre MVP)

**Meta:** migración de versión de pack + scoping/aislamiento completo.

### Entregables
- `engine/requirements/migration.ts` (diff dos versiones de pack → mapeos sugeridos).
- `convex/migration.ts`.
- `engine/visibility/resolveAccess.ts` (reglas puras rol/proceso/línea/shared).
- Pase de visibilidad aplicado en TODAS las queries Convex.
- Seed demo copyright-safe.
- Unit tests para `engine/`.
- Tests de permisos y tenancy.
- Playwright para flujos críticos.

### Aceptación (Done when)
- [ ] Importar versión nueva de un pack; mapeos viejos quedan pinneados a la versión anterior (nunca sobrescritos).
- [ ] Diff de versiones propone `accept` / `mark N/A` / `crear nuevo control`.
- [ ] Audit history muestra qué versión de pack estaba vigente en cada momento.
- [ ] `resolveAccess.ts` aplica reglas rol/proceso/línea/shared en TODAS las queries.
- [ ] External ve solo artefactos publicados (docs efectivos + ciclos cerrados); sin drafts/config/en-progreso.
- [ ] User no puede aprobar su propio documento ni cerrar ciclos.
- [ ] Manager ve su org (o su línea si es line-manager).
- [ ] Docs shared/global visibles más allá de su proceso primario.
- [ ] Aislamiento cross-tenant: query con `orgId` ajeno devuelve `[]` (test verde).
- [ ] 0 fugas cross-tenant; 0 accesos external a contenido no publicado.

**KPI:** **0** fugas cross-tenant; **0** accesos external a contenido no publicado; migración de versión sin perder evaluaciones ni documentos históricos; suite completa pasa en CI en < 5 minutos.

**Dependencia:** M5.

---

## Invariantes verificadas al cierre

- [ ] Todas las invariantes obligatorias vigentes desde M0 están verificadas por tests, guards o revisión explícita antes de release.

---

## Prueba maestra de agnosticismo (gate de release, BLOQUEANTE)

- [ ] `engine/` no contiene ningún literal de estándar (grep automático limpio: sin "ISO", números de cláusula, códigos de formato, ni nombres de estándar como ISO/IEC/ASTM/FDA/etc.).
- [ ] Dos estándares estructuralmente distintos funcionan end-to-end sin ninguna diferencia de código.
- [ ] Un estándar revisado se importa como nueva versión de pack — **0 cambios de código**.
- [ ] Las tablas de `convex/schema.ts` no mencionan estándares concretos.

---

## Flujo end-to-end de validación (release gate, 12 pasos)

El MVP está listo cuando una organización nueva puede ejecutar:

1. Crear línea y procesos.
2. Invitar/asignar usuarios (manager, user, external).
3. Importar un standard pack genérico.
4. Definir aplicabilidad.
5. Crear documentos y aprobar versión oficial.
6. Crear controles asociados a requisitos.
7. Subir evidencia o finalizar forms.
8. Crear ciclo de auditoría.
9. Evaluar controles.
10. Cerrar ciclo con snapshot.
11. Ver readiness, gaps y cobertura.
12. Consultar audit trail.

Si los 12 pasos pasan + invariantes verdes + prueba maestra de agnosticismo verde → release.

---

## Matriz de dependencias entre targets

```text
M0 (Fundación)
  |
  v
M1 (Tenancy & estándares)
  |-- Tenant, roles y process map
  |-- Standard pack import
  `-- Applicability
  |
  v
M2 (Documentos controlados)
  |-- Document lifecycle
  `-- Typed document-requirement links
  |
  v
M3 (Controles & ciclos)
  |-- Controls & rule interpreter
  `-- Audit cycle closure
  |
  v
M4 (Readiness, cobertura & dashboard)
  |-- Coverage/readiness engine
  |-- Coverage matrix
  `-- Dashboard MVP
  |
  v
M5 (Evidencia, CAPA & soporte)
  |-- Evidence & records
  |-- Native forms
  |-- Findings/actions
  `-- Audit trail/notifications
  |
  v
M6 (Migración & visibilidad)
  |-- Pack migration
  |-- Visibility/isolation
  `-- Release candidate
```

**Regla de dependencia:** un target puede empezar implementación de `engine/` en paralelo con su dependencia, pero no se cablea a Convex ni UI hasta que la dependencia esté estable.

---

## Definiciones

- **Hecho (Done):** aceptación verificada + tests + typecheck + guardas continuas pasan.
- **Target:** unidad entregable con criterios funcionales verificables.
- **Milestone (M):** agrupación estratégica de targets que entrega valor observable.
- **KPI:** métrica cuantitativa que define éxito del milestone/target.
