<!-- Función de este md: Fase actual, último commit, siguiente micro-tarea -->

# Estado Actual — PulseLedger

- **Fase actual:** Fase 3 — API REST (en curso)
- **Último commit:** (persistence): implement sqlite subscription repository and integration tests
- **Estado del repositorio:** Micro-tarea 3.1 completada con éxito. `typecheck`, `lint` y `test` en verde (52 tests pasados).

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
- [x] **Fase 2 — Persistencia con SQLite + Drizzle:**
  - Puertos de repositorio en `src/application/ports/` (`SubscriptionRepository`, `TransactionRepository`) y `src/application/index.ts`.
  - Esquema Drizzle (`subscriptions`, `transactions`), conexión SQLite con `PRAGMA foreign_keys = ON` y WAL (`client.ts`), migrador (`migrate.ts`) y migración inicial en `drizzle/`.
  - Repositorios CRUD `SqliteSubscriptionRepository` y `SqliteTransactionRepository` (`src/infrastructure/repositories/`) y barrel `src/infrastructure/index.ts`.
  - Tests de integración en memoria con migraciones aplicadas en `tests/infrastructure/db-helper.ts`, `tests/infrastructure/sqlite-subscription-repository.test.ts` y `tests/infrastructure/sqlite-transaction-repository.test.ts`.
- [x] **Fase 3 — API REST (Micro-tarea 3.1):**
  - Creación de `src/application/errors.ts` (`AppError`, `NotFoundError`, `ValidationError`).
  - Casos de uso de aplicación (`transactions.ts`, `subscriptions.ts`, `reports.ts`) con validación Zod, rechazo de bodies vacíos en PATCH y comprobación de existencia de suscripciones.
  - Middlewares HTTP (`async-handler.ts`, `error-handler.ts`) con formato de error JSON unificado `{ error: { code, message, details? } }`.
  - Actualización de `createApp()` con inyección de dependencias y resolución perezosa para evitar creación de BD en disco durante health checks.

## Siguiente micro-tarea
- [ ] **Fase 3 (Micro-tarea 3.2):** Routers REST (`src/interfaces/http/routes/transactions.routes.ts`, `subscriptions.routes.ts`, `reports.routes.ts`), montaje en `app.ts` y tests de integración HTTP para `/transactions`.

## Notas / Decisiones tomadas
- Se seleccionó `tsx` como runner de desarrollo local (`dev`: `tsx watch src/interfaces/http/server.ts`) por compatibilidad directa con ESM/NodeNext.
- Los tests de integración HTTP usan `fetch` nativo de Node contra `app.listen(0)` para mantener las dependencias mínimas.
- Los importes monetarios se manejan de manera estricta en céntimos enteros positivos (`amountCents: number`, `int().positive()`) para erradicar errores de coma flotante IEEE-754.
- `decimalToCents` descompone las partes entera y decimal en cadena (`string`) y las convierte con `parseInt` y padding, sin multiplicaciones de coma flotante.
- Se eligió `better-sqlite3` con `drizzle-orm` y puertos asíncronos (`Promise<...>`) en `src/application/ports/` para facilitar una futura migración limpia a PostgreSQL.
- `getDb()` en `src/infrastructure/db/client.ts` es perezoso para evitar creación de ficheros SQLite en disco durante tests en memoria (`:memory:`).

