# Workflow de Desarrollo — Agnostic QMS (MVP)

Complementa `D_plan.md` (que/por que) y `D_target.md` (criterios de aceptacion).

---

## 1. Regla de Oro

**Engine puro primero (con tests), luego capa Convex, luego UI. Cada dominio se completa verticalmente antes de pasar al siguiente.**

No se permite tener UI de controles si el `ruleInterpreter.ts` no tiene tests verdes. No se permite tener queries Convex sin helper `auth.ts`.

---

## 2. Ciclo de Trabajo por Feature (7 pasos)

Cada feature pasa por este ciclo estricto:

### Paso 1 — Modelar
- Confirmar tablas afectadas en `qm-schema.md`.
- Confirmar tipos compartidos en `engine/types.ts`.
- Confirmar invariantes de dominio (que no puede pasar, que siempre debe pasar).
- **Salida:** lista de tablas + tipos + invariantes escrita en nota del ticket.

### Paso 2 — Engine first
- Implementar reglas puras en `engine/<dominio>/`.
- Evitar imports de Convex, React, Clerk, storage o fetch.
- Pasar todos los datos como argumentos.
- **Retornar resultados explicitos, no lanzar errores para estados normales de negocio.** Usar objetos de resultado `{status, data, violations[]}`.
- **Salida:** funcion pura implementada.

### Paso 3 — Tests unitarios
- Cubrir caso feliz.
- Cubrir blockers / caminos de error de negocio.
- Cubrir invariantes cuando sean pure-domain.
- Cubrir casos borde de reglas JSON (arbol vacio, referencia circular, valor nulo).
- **Salida:** tests Vitest verdes; cobertura de funciones criticas >= 80%.

### Paso 4 — Convex thin layer
- Resolver usuario y `orgId` desde Clerk via `lib/auth.ts`.
- Ignorar cualquier `orgId` enviado por cliente como fuente de verdad.
- Filtrar por `orgId` en toda query; aplicar scope por rol, linea y proceso via `lib/scope.ts`.
- Delegar decisiones de negocio al `engine/`.
- Escribir audit trail para cambios de estado.
- **Verificar invariantes aqui:** no al final del sprint; en este paso.
- **Salida:** mutations/queries implementadas; audit trail escribe en transiciones.

### Paso 5 — UI minima
- Crear pantallas funcionales antes que polish visual.
- Mostrar estados derivados desde queries reales; evitar mocks permanentes.
- Mantener flujos principales navegables.
- **Criterio de aceptacion UI:** sin errores de hydration; navegable en desktop; datos reales en cada pantalla.
- **Salida:** ruta navegable con datos reales.

### Paso 6 — E2E
- Agregar Playwright solo para flujos criticos que tocan esta feature.
- Validar que UI use datos reales.
- Validar permisos de usuario cuando sea visible desde UI.
- **Salida:** spec de Playwright agregado; pasa en local.

### Paso 7 — Hardening
- Revisar aislamiento multi-tenant (query con orgId ajeno -> vacio).
- Revisar scoping por proceso.
- Revisar audit trail en transiciones.
- Revisar que no se haya hardcodeado ningun estandar (correr grep manualmente).
- **Salida:** checklist de hardening firmado (mentalmente o en PR).

---

## 3. Iteraciones de Construccion

Mapeo a build order de `qm-code.md`. Cada iteracion incluye archivos exactos, DoD y salida.

### Iteracion 1 — Schema + Auth
- `convex/schema.ts`: todas las tablas genericas; cada tabla indice `by_org`.
- `convex/lib/auth.ts`: Clerk identity -> `{ orgId, user, role }`; enforce tenant.
- `convex/lib/scope.ts`: helper base; visibilidad sera completada en Iteracion 10.
- Wiring Clerk org en Next.js `(auth)/`.
- **DoD:**
  - [ ] Usuario se autentica; se resuelve su org.
  - [ ] Ninguna query sin `orgId`; query sin filtro no compila o falla lint.
  - [ ] Vitest smoke pasa; Playwright smoke pasa.
- **Salida:** usuario autenticado, org resuelta, ninguna query sin `orgId`.

### Iteracion 2 — Organizaciones
- `convex/organizations.ts`: mutations/queries de org, line, process, user, userProcess.
- UI `admin/`: crear/editar org, lineas, procesos, invitar usuarios, asignar scope.
- UI `src/app/(app)/processes/`: mapa de procesos (estrategico/core/soporte/evaluacion, jerarquia padre-hijo).
- **DoD:**
  - [ ] Tenant con procesos y usuarios scoped.
  - [ ] Manager ve su org o su linea; user solo procesos asignados; external no ve drafts.
  - [ ] Tests de aislamiento: query con orgId ajeno devuelve vacio.
- **Salida:** tenant con procesos y usuarios scoped.

### Iteracion 3 — Estandares + Importacion + Aplicabilidad
- `convex/standards.ts`: standardPacks (versionados) + requirements (arbol) + equivalences CRUD.
- `convex/import.ts`: importacion generica `{standard, requirements[]}`.
- `engine/requirements/tree.ts`: helpers de arbol anidado, rollups de seccion.
- `engine/requirements/applicability.ts`: resolver applicable/na/partial por scope.
- `convex/applicability.ts`: decisiones (justificar/aprobar/revisar) + audit entry.
- UI `standards/`: importar pack, arbol de requisitos, editar aplicabilidad.
- **DoD:**
  - [ ] Importar estandar sin codigo; segundo estandar distinto funciona en mismo tenant.
  - [ ] Arbol renderiza jerarquia anidada con rollups.
  - [ ] Decision no-aplicable/partial exige justificacion + aprobador + fecha + scope + revision.
  - [ ] Solo requisitos applicable cuentan para cobertura.
  - [ ] Sin literales de estandar en `engine/`.
- **Salida:** importar estandar sin codigo; decidir aplicabilidad con justificacion.

### Iteracion 4 — Documentos Controlados
- `engine/documents/lifecycle.ts`: maquina de estados fija `draft -> under_review -> changes_requested -> approved -> effective -> under_revision -> superseded -> obsolete -> withdrawn -> archived`.
- `convex/documents.ts`: documents + documentVersions + documentRequirementLinks tipados.
- Flujo candidato -> oficial: subir candidato -> revisar (approve/reject/request changes) -> aprobar -> adjuntar PDF oficial -> marcar controlado inmutable.
- Enforce preparer != approver.
- UI `documents/`: biblioteca, versiones, workflow de aprobacion, enlaces tipados.
- **DoD:**
  - [ ] Documento pasa ciclo completo.
  - [ ] Oficial inmutable una vez efectivo.
  - [ ] Enlaces tipados documento-requisito soportan multi-estandar.
  - [ ] Cada transicion escribe audit trail.
  - [ ] `auditTrail` y snapshots asociados no aceptan update/delete.
- **Salida:** documento pasa ciclo completo; oficial inmutable una vez efectivo.

### Iteracion 5 — Controles + Reglas
- `engine/controls/ruleInterpreter.ts`: DSL data-rule (all/any/eq/gte/lte/exists/empty).
- `engine/controls/evaluateControl.ts`: def de control + inputs -> pass/fail/na/pending.
- `engine/controls/ruleFunctions/index.ts`: registro nombre->funcion (casi vacio; escape controlado a codigo nombrado).
- `convex/controls.ts`: definiciones + controlRequirements.
- Modos de cumplimiento internos: `manual_file`, `manual_status`, `native_form`, `justified_not_applicable`. `calculated` y `external` quedan reservados.
- UI `controls/` + `components/rule-builder/`: editor field/op/value, all/any.
- **DoD:**
  - [ ] Crear control con regla data-first editable sin deploy.
  - [ ] Interpreter soporta eq/gte/lte/exists/empty/all/any.
  - [ ] Escape a funcion nombrada disponible.
  - [ ] controlRequirements liga control a clausulas (muchos-a-muchos).
  - [ ] Modos internos cableados sin branching por estandar.
- **Salida:** crear control con regla data-first editable sin deploy.

### Iteracion 6 — Ciclos de Auditoria
- `engine/cycles/workflow.ts`: aplicar transicion contra config de workflow.
- `engine/cycles/closureGuards.ts`: chequeo de controles bloqueantes.
- `engine/cycles/evaluateCycle.ts`: evaluar todos los controles -> resumen.
- `convex/cycles.ts`: auditCycles, workflows, transiciones.
- `convex/evaluations.ts`: controlEvaluations.
- `convex/snapshots.ts`: JSON congelado en cierre.
- Seed `seeds/workflow.default.json` (open -> in_progress -> closed + reopen).
- UI `cycles/`: abrir, evaluar, cerrar; transicion valida bloqueantes + escribe audit.
- **DoD:**
  - [ ] Ciclo se cierra solo si controles criticos pasan.
  - [ ] Snapshot congelado al cerrar; `frozen=true`.
  - [ ] Reopen con razon.
  - [ ] Division definicion/evaluacion: definicion permanente, evaluacion por ciclo.
- **Salida:** ciclo se cierra solo si controles criticos pasan; snapshot al cerrar.

### Iteracion 7 — Readiness + Cobertura + Dashboard
- `engine/readiness/coverageStatus.ts`: por requisito `covered`, `partially_covered`, `uncovered`, `not_applicable`, `needs_review`, `stale_evidence`, `blocked`, `blocked_by_overdue_action`.
- `engine/readiness/readinessEngine.ts`: readiness por scope; `pass`, `warning`, `blocker`, `not_applicable`.
- `convex/readiness.ts`: queries de cobertura + readiness.
- UI `coverage/`: matriz de cobertura.
- UI `dashboard/`: readiness, cobertura, acciones vencidas, hallazgos abiertos, docs pendientes, evidencia por expirar, auditorias proximas.
- **DoD:**
  - [ ] Readiness computado (no conteo crudo).
  - [ ] Matriz muestra clausula -> elementos mapeados + status.
  - [ ] Dashboard refleja cambio de estado en tiempo real.
  - [ ] Overdue actions y stale evidence afectan readiness.
- **Salida:** readiness computado; dashboard con brechas.

### Iteracion 8 — Registros, Formularios, Hallazgos, Soporte
- `convex/records.ts`: records.
- `convex/evidence.ts`: evidence + subida/descarga.
- `engine/forms/validateFormData.ts` + `convex/forms.ts`: form defs + formRecords + finalize (snapshot).
- UI `components/form-builder/` + `form-render/`.
- `convex/findings.ts`: findings + actions + verificacion (CAPA).
- UI `findings/` + `actions/` (action center).
- `convex/audit.ts`: auditTrail append-only.
- `convex/notifications.ts`: notificaciones in-app event-driven.
- **DoD:**
  - [ ] Evidencia, registros, formularios nativos, CAPA, notificaciones funcionando.
  - [ ] Finalizar form crea snapshot inmutable.
  - [ ] Un form finalizado puede probar un control `native_form`.
  - [ ] Audit trail append-only en toda accion que cambia estado.
- **Salida:** evidencia, registros, formularios nativos, CAPA, notificaciones funcionando.

### Iteracion 9 — Migracion de Packs (opcional / diferida si retraso)
- `engine/requirements/migration.ts`: diff dos versiones de pack -> mapeos sugeridos.
- `convex/migration.ts`: migracion de version.
- **DoD:**
  - [ ] Pack revisado; mapeos viejos pinneados; asistente propone accept/na/nuevo control.
  - [ ] Audit history muestra version de pack vigente en cada momento.
- **Salida:** mapeos pinneados; migracion asistida.

### Iteracion 10 — Pase de Visibilidad
- `engine/visibility/resolveAccess.ts`: reglas puras rol/proceso/linea/shared.
- Aplicar scoping en TODAS las queries Convex.
- Verificar: external ve solo publicado (docs efectivos + ciclos cerrados); user no aprueba propio doc ni cierra ciclo; manager ve su org/linea; docs shared/global visibles mas alla de proceso primario.
- **DoD:**
  - [ ] Aislamiento y scoping completos y testeados.
  - [ ] 0 fugas cross-tenant; 0 accesos external a contenido no publicado.
  - [ ] Scoping por shared/global testeado.
- **Salida:** aislamiento y scoping completos.

---

## 4. Definition of Done (por iteracion y por feature)

Una iteracion / feature esta done cuando:

- [ ] Tiene schema o tipos actualizados.
- [ ] Tiene logica en `engine/` si hay decision de negocio.
- [ ] Tiene tests unitarios para el engine (cobertura >= 80% de funciones criticas).
- [ ] Sus Convex functions resuelven `orgId` desde `lib/auth.ts`.
- [ ] Toda query filtra por `orgId`.
- [ ] Aplica role/scope via `lib/scope.ts`.
- [ ] Escribe audit trail si cambia estado.
- [ ] La UI puede ejecutar el flujo principal con datos reales (sin mocks permanentes).
- [ ] No introduce referencias a un estandar concreto en `engine/` ni `schema.ts`.
- [ ] No introduce branching por estandar en `engine/`; los paths agnosticos quedan cubiertos por tests.
- [ ] Snapshots y audit trail son append-only / inmutables.
- [ ] Pass lint + typecheck.
- [ ] Pass tests unitarios.
- [ ] Pass tests de aislamiento (si aplica nueva query).

---

## 5. Guardas Continuas (cada PR)

1. **Grep anti-estandar:** buscar en `engine/` y `schema.ts` cadenas "ISO", numeros de clausula tipo `7.5.1`, codigos de formato de estandar. PR debe fallar si aparece.
2. **Test de aislamiento tenant:** query con `orgId` ajeno devuelve vacio o lanza error autorizado.
3. **Test de inmutabilidad:** intento de mutar documento efectivo/snapshot/audit trail es rechazado; `auditTrail` no acepta update/delete.
4. **Lint + typecheck + Vitest + Playwright criticos:** pasan en CI antes de merge.
5. **Revisión manual de permisos:** al menos 1 PR por iteracion debe ser probado con usuarios manager/user/external.
6. **Sin `orgId` del cliente como autoridad:** `auth.ts` siempre lo recalcula; tests verifican que el cliente no puede inyectarlo.
7. **Sin branching por estandar en `engine/`:** cobertura de paths agnosticos verificada.

---

## 6. Workflow de QA

1. Ejecutar unit tests (`pnpm test`).
2. Ejecutar typecheck (`pnpm typecheck`).
3. Ejecutar lint (`pnpm lint`).
4. Ejecutar Playwright para flujos criticos (`pnpm test:e2e`).
5. Revisar busqueda de strings prohibidos o sospechosos:
   - nombres de estandares en `engine/` (ISO, IEC, ASTM, FDA, etc.)
   - clause numbers hardcodeados
   - `orgId` recibido desde cliente como autoridad
   - mutaciones directas sobre snapshots o audit trail
6. Revisar permisos manualmente con usuarios manager, user y external.
7. Revisar que no haya mocks permanentes en UI (todo debe venir de queries reales).

---

## 7. Workflow de Release Candidate

1. Crear organizacion demo.
2. Importar pack generico demo (copyright-safe).
3. Crear procesos.
4. Crear documento y aprobar version official/effective.
5. Crear controles y reglas.
6. Crear evidencia o finalizar form nativo.
7. Crear ciclo de auditoria.
8. Evaluar controles.
9. Cerrar ciclo (verificar que blockers funcionan).
10. Reopen con razon (verificar reopen).
11. Ver dashboard y coverage matrix.
12. Revisar audit trail completo.
13. Ejecutar suite completa: grep agnostico + Vitest + Playwright + cross-tenant + inmutabilidad + guardas.
14. Ejecutar **prueba maestra de agnosticismo**.

---

## 8. Convenciones

### Commits
```
feat|fix|test|chore|refactor|docs(scope): descripcion

Ejemplos:
feat(controls): add rule interpreter for gte/lte
fix(documents): reject mutation on effective version
test(engine): add agnosticism grep test
chore(schema): add index by_org to evidence table
```

### Branching
- Un dominio por rama: `feat/iteracion-N-dominio`.
- No mergear sin PR + code review + CI verde.
- Rebase antes de merge para historial lineal.

---

## 9. Invariantes a Verificar en Cada Iteracion

- Cada registro pertenece a un tenant (`orgId`).
- Toda query filtra por `orgId` como primer filtro.
- Documentos oficiales inmutables una vez aprobados y efectivos.
- Links editables externos nunca son archivos oficiales controlados.
- No-/parcial-aplicabilidad exige justificacion y aprobacion.
- Cobertura traza a procesos y evidencia, no solo a documentos.
- Un proceso Y un documento pueden satisfacer requisitos de multiples estandares.
- Una linea puede tener aplicabilidad/evidencia/owners locales.
- Cada transicion de estado escribe evento de audit trail.
- `auditTrail` y snapshots son append-only: no update/delete.
- External ve solo archivos y evidencia publicados explicitamente.
- No hay branching por estandar en `engine/`; nuevos estandares entran por datos, no por codigo.
