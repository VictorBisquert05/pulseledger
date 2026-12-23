<!-- Función de este md: Fase actual, último commit, siguiente micro-tarea -->

# Estado Actual — PulseLedger

- **Fase actual:** Fase 1 — Dominio
- **Último commit:** (pendiente de commit tras micro-tareas de dominio)
- **Estado del repositorio:** Micro-tarea 1 de Fase 1 completada (`typecheck`, `lint` y `test` en verde con 24 tests).

## Completado
- [x] Definición de producto, stack y arquitectura.
- [x] Creación de `docs/SPEC.md` y `docs/STATE.md`.
- [x] **Fase 0 — Cimientos:**
  - Configuración raíz (`package.json`, `tsconfig.json`, `.gitignore`, `.clineignore`, `.env.example`).
  - Calidad y testing (`eslint.config.mjs`, `.prettierrc`, `vitest.config.ts`).
  - Estructura base de arquitectura (`src/domain/`, `src/application/`, `src/infrastructure/` con `.gitkeep`, y `src/interfaces/http/`).
  - Servidor Express mínimo (`app.ts`, `server.ts`) con `GET /health` y test de integración en Vitest (`tests/interfaces/http/health.test.ts`).
- [x] **Fase 1 — Dominio (Micro-tarea 1):**
  - Primitivas de moneda, importes en céntimos y fechas (`src/domain/money.ts`).
  - Conversión segura decimal a céntimos (`decimalToCents`) evitando multiplicaciones flotantes directas.
  - Entidad `Transaction`, esquemas Zod y factoría `createTransaction` (`src/domain/transaction.ts`).
  - Eliminación de `src/domain/.gitkeep`.
  - Tests unitarios en `tests/domain/money.test.ts` y `tests/domain/transaction.test.ts`.

## Siguiente micro-tarea
- [ ] **Fase 1 — Dominio (Micro-tarea 2):** Creación de la entidad base `Subscription`, esquemas de validación Zod y helper de cálculo mensual equivalente en `src/domain/subscription.ts`, junto a sus tests unitarios en `tests/domain/subscription.test.ts`.

## Notas / Decisiones tomadas
- Se seleccionó `tsx` como runner de desarrollo local (`dev`: `tsx watch src/interfaces/http/server.ts`) por compatibilidad directa con ESM/NodeNext.
- Los tests de integración HTTP usan `fetch` nativo de Node contra `app.listen(0)` para mantener las dependencias mínimas.
- Los importes monetarios se manejan de manera estricta en céntimos enteros positivos (`amountCents: number`, `int().positive()`) para erradicar errores de coma flotante IEEE-754.
- `decimalToCents` descompone las partes entera y decimal en cadena (`string`) y las convierte con `parseInt` y padding, sin multiplicaciones de coma flotante.