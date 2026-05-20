# Prompts iniciales — Semana 9 (Backend asistido por IA)

> Asistente utilizado: **Claude Code (Opus 4.7, 1M context)** dentro de VSCode.
> Stack del proyecto: Node.js + TypeScript + Express + Prisma + PostgreSQL.
> Estructura ya existente: `routes/` → `presentation/controllers/` → `application/services/` → `domain/models/`.
>
> Objetivo de la sesión: implementar dos endpoints (`GET /positions/:id/candidates` y `PUT /candidates/:id/stage`) **respetando la estructura por capas** que ya estaba en el repo, aplicando los principios de la semana 9 (Extract Method, SRP, validación robusta en el service, controllers delgados).

---

## 1. Prompt de contexto inicial

```
Estoy tomando un curso de IA, esta es mi semana 9.
Quiero pasarte la teoria de esta semana para que veas los temas y en base a eso me ayudes a realizar el ejercicio de esta semana.
```

A continuación se pegó la teoría completa de la semana 9 (Refactorización en la era agéntica + Buenas prácticas backend: DDD, Hexagonal, SOLID/DRY/CUPID, patrones de diseño con criterio).

**Por qué:** dar al agente el "lenguaje compartido" antes de pedirle código. Igual que Fowler funciona como vocabulario humano‑a‑humano, esta teoría fija el vocabulario humano‑a‑IA de la sesión.

---

## 2. Prompt del ejercicio

```
Este es mi ejercicio:
[enunciado oficial de la semana 9 — dos endpoints para una vista kanban de candidatos por posición]

Ya estamos en la carpeta, en donde trabajaremos, ya lo clone aqui.
```

---

## 3. Prompts de diseño (antes de tocar código)

Antes de generar código, dos decisiones de contrato resueltas con el agente:

**3.1 — Body del PUT.** Un candidato puede tener varias aplicaciones; el endpoint necesita saber cuál mover.
Opción elegida:

```
Body: { applicationId, newInterviewStepId }
```

**Por qué:** más explícito que `{ positionId, newStepName }` y evita lookups por nombre. Es la FK directa contra `InterviewStep` que ya existe en el schema Prisma.

**3.2 — Nivel de validación del PUT.**
Opción elegida: **validación robusta** — verificar que (a) la `Application` existe, (b) pertenece al `candidateId` de la URL, (c) el nuevo `InterviewStep` pertenece al `InterviewFlow` de esa `Position`. Devolver 400/403/404 con mensaje claro.

**Por qué:** el endpoint expone una operación que mueve estado de negocio (kanban). Sin estas invariantes, un cliente malicioso o un bug del frontend podría mover un candidato a una etapa que no existe en su flow.

---

## 4. Prompt de implementación (el que materializó el código)

> Este es el prompt mental que se usó como guía para emitir los diffs. Está redactado al estilo "Fowler agéntico" de la teoría: patrón explícito, fronteras intactas, criterio de éxito claro.

```
Implementa dos endpoints en el backend respetando la estructura existente
(routes → controllers → services → prisma). No introduzcas dependencias nuevas.

1) GET /positions/:id/candidates
   - Nuevo positionService.getCandidatesByPosition(positionId).
   - Nuevo positionController.getCandidatesByPositionController.
   - Nuevo positionRoutes con GET /:id/candidates, montado en index.ts bajo /positions.
   - Respuesta por candidato: { candidateId, applicationId, fullName,
     currentInterviewStep (nombre del step), averageScore (promedio de
     interview.score, null si no hay scores) }.
   - 404 si la position no existe.

2) PUT /candidates/:id/stage
   - Body: { applicationId, newInterviewStepId } (ambos enteros positivos).
   - Nuevo applicationService.updateCandidateStage con TRES validaciones,
     cada una en su propia función privada (Extract Method desde el primer
     borrador, no después):
       a) loadApplicationOwnedBy(applicationId, candidateId)
          → 404 si no existe; 403 si la application no pertenece al candidate.
       b) ensureStepBelongsToFlow(stepId, interviewFlowId)
          → 404 si el step no existe; 400 si no pertenece al flow de la position.
       c) httpError(status, message) helper para no repetir el patrón
          "new Error + (error as any).status = ...".
   - Nuevo controller updateCandidateStageController en candidateController.ts.
   - Nueva ruta PUT /:id/stage en candidateRoutes.ts.

Restricciones:
- No tocar la firma pública de los endpoints existentes ni el contrato de respuesta.
- Controllers delgados: solo parseo de params/body, llamada al service, mapeo de
  error.status → res.status. Toda la lógica de negocio vive en el service.
- Tipar inputs y outputs (interfaces UpdateStageInput y CandidateInProcess).
- Nombres del dominio: nada de "process_data" o "helper". Usamos el vocabulario
  del schema Prisma (Application, InterviewStep, InterviewFlow, Position).
```

---

## 5. Checklist de revisión del diff (la del bloque "Cómo revisar un refactor generado por IA")

Verificado manualmente antes de cerrar la entrega:

- [x] **¿Cambió el comportamiento externo de endpoints existentes?** No. `POST /candidates`, `GET /candidates/:id` y `POST /upload` siguen exactamente igual.
- [x] **¿La intención quedó clara?** Cada función privada en `applicationService.ts` tiene un nombre que dice qué invariante protege.
- [x] **¿Nombres genéricos?** Ninguno. Todos los identificadores vienen del dominio (`loadApplicationOwnedBy`, `ensureStepBelongsToFlow`, `computeAverageScore`).
- [x] **¿Comentarios borrados?** Se conservaron los comentarios originales del repo. No se añadieron comentarios decorativos de tipo "// helper".
- [x] **¿Código muerto?** No quedaron imports huérfanos. `addCandidate` se sigue re‑exportando porque ya estaba expuesto así por el controller original.

---

## 6. Cómo probar manualmente

```bash
# 1. Levantar la BD (docker compose) y aplicar migraciones + seed:
cd backend
npx prisma migrate dev
npx prisma db seed

# 2. Arrancar el backend en modo dev:
npm run dev

# 3. Endpoint 1 — listar candidatos en proceso de la position 1:
curl http://localhost:3010/positions/1/candidates

# 4. Endpoint 2 — mover el candidato 1, application 1, al step 2:
curl -X PUT http://localhost:3010/candidates/1/stage \
  -H "Content-Type: application/json" \
  -d '{"applicationId": 1, "newInterviewStepId": 2}'
```

---

## 7. Decisiones de diseño que NO se delegaron al agente

Siguiendo la regla "Nunca lo delegues (todavía)" de la teoría:

1. **Forma del body del PUT.** Decisión de contrato HTTP → la tomé yo (con AskUserQuestion).
2. **Qué invariantes proteger.** Decisión de producto/seguridad → la tomé yo: el dueño de la application debe coincidir con el `:id` de la URL, y el nuevo step debe pertenecer al flow de esa position.
3. **No introducir hexagonal puro / Result type / DI container.** Decisión de proporcionalidad: el repo usa Active Record + servicios. Meter un puerto/adaptador o un `Either<E,T>` solo en estos dos endpoints sería incoherente con el resto del código. La teoría lo dice explícitamente: "Empieza siempre con arquitectura en capas y refactoriza a hexagonal cuando el dominio pida aislarse del framework".
