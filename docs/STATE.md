<!-- Función de este md: Fase actual, último commit, siguiente micro-tarea -->

# Estado Actual — PulseLedger

- **Fase actual:** Fase 2 — Persistencia con SQLite + Drizzle (Fase 1 completada)
- **Último commit:** (pendiente de commit tras cierre de Fase 1)
- **Estado del repositorio:** Fase 1 — Dominio completada con éxito (`typecheck`, `lint`, `test` con 39 tests unitarios/integración en verde, y `build` compilado correctamente).

## Completado
- [x] Definición de producto, stack y arquitectura.
- [x] Creación de `docs/SPEC.md` y `docs/STATE.md`.
- [x] **Fase 0 — Cimientos:**
  - Configuración raíz (`package.json`, `tsconfig.json`, `.gitignore`, `.clineignore`, `.env.example`).
  - Calidad y testing (`eslint.config.mjs`, `.prettierrc`, `vitest.config.ts`).
  - Estructura base de arquitectura (`src/domain/`, `src/application/`, `src/infrastructure/` con `.gitkeep`, y `src/interfaces/http/`).
  - Servidor Express mínimo (`app.ts`, `server.ts`) con `GET /health` y test de integración en Vitest (`tests/interfaces/http/health.test.ts`).
- [x] **Fase 1 — Dominio:**
  - Primitivas de moneda, importes en céntimos y fechas (`src/domain/money.ts`).
  - Conversión segura decimal a céntimos (`decimalToCents`) evitando multiplicaciones flotantes directas.
  - Entidad `Transaction`, esquemas Zod y factoría `createTransaction` (`src/domain/transaction.ts`).
  - Eliminación de `src/domain/.gitkeep`.
  - Entidad `Subscription`, esquemas de validación Zod, factoría `createSubscription` y helper `getMonthlyEquivalentCents` (`src/domain/subscription.ts`).
  - Cálculo de balance mensual puro con validación estricta de divisas y meses (`src/domain/monthly-balance.ts`).
  - Punto de entrada público de dominio (`src/domain/index.ts`).
  - Tests unitarios completos en `tests/domain/money.test.ts`, `tests/domain/transaction.test.ts`, `tests/domain/subscription.test.ts` y `tests/domain/monthly-balance.test.ts`.

## Siguiente micro-tarea
- [x] **Fase 2 — Persistencia (Micro-tarea 2.1):** Configuración de Drizzle ORM y SQLite, puertos de aplicación (`TransactionRepository`, `SubscriptionRepository`), esquemas de base de datos y migración inicial.
- [x] **Fase 2 — Persistencia (Micro-tarea 2.2):** Implementación de `SqliteSubscriptionRepository`, helper de pruebas con migraciones (`tests/infrastructure/db-helper.ts`) y tests de integración CRUD + filtros.
- [ ] Siguiente micro-tarea: **Micro-tarea 2.3** — Implementación de `SqliteTransactionRepository`, tests de integración y cierre de Fase 2.

## Notas / Decisiones tomadas
- Se seleccionó `tsx` como runner de desarrollo local (`dev`: `tsx watch src/interfaces/http/server.ts`) por compatibilidad directa con ESM/NodeNext.
- Los tests de integración HTTP usan `fetch` nativo de Node contra `app.listen(0)` para mantener las dependencias mínimas.
- Los importes monetarios se manejan de manera estricta en céntimos enteros positivos (`amountCents: number`, `int().positive()`) para erradicar errores de coma flotante IEEE-754.
- `decimalToCents` descompone las partes entera y decimal en cadena (`string`) y las convierte con `parseInt` y padding, sin multiplicaciones de coma flotante.