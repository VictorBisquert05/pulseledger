<!-- Función de este md: Fase actual, último commit, siguiente micro-tarea -->

# Estado Actual — PulseLedger

- **Fase actual:** Fase 4 — Categorías, presupuestos mensuales y alertas de umbral (en progreso)
- **Último commit:** feat(application): fix budget evaluation edge cases, add ConflictError, and repository ports
- **Estado del repositorio:** MT-4.3 y MT-4.4 completadas. `typecheck`, `lint` y `test` en verde (95 tests pasando en 13 suites).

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
- [x] **Fase 3 — API REST (Completada):**
  - Casos de uso de aplicación y validación Zod robusta en `src/application/use-cases/`.
  - Middlewares HTTP centralizados (`async-handler.ts`, `error-handler.ts`) con formato de error JSON unificado `{ error: { code, message, details? } }`.
  - Routers Express para `/transactions`, `/subscriptions` y `/reports/monthly-balance`.
  - Helper de test HTTP (`test-app-helper.ts`) y suites de integración HTTP completas (`transactions.test.ts`, `subscriptions.test.ts`, `reports.test.ts`).
  - Actualización de `server.ts` para aplicar migraciones automáticamente al arrancar el servidor real.
- [x] **Fase 4 — Categorías, presupuestos mensuales y alertas de umbral (en progreso):**
  - [x] **MT-4.1:** Dominio de Categorías: Entidad `Category`, `CategoryKindSchema` (`'expense' | 'income' | 'both'`), helper puro `normalizeCategoryName`, esquemas Zod (`CategorySchema`, `CreateCategorySchema`), factoría pura `createCategory` y suite unitaria en `tests/domain/category.test.ts`.
  - [x] **MT-4.2:** Dominio de Presupuestos: Entidad `Budget`, `BudgetAlertStatusSchema` (`'ok' | 'warning' | 'exceeded'`), esquemas Zod (`BudgetSchema`, `CreateBudgetSchema`, `UpdateBudgetSchema`), factoría pura `createBudget` y suite unitaria en `tests/domain/budget.test.ts`.
  - [x] **MT-4.3 — Dominio: Reglas de evaluación de consumo/alertas + barrel**: crear `src/domain/budget-evaluation.ts` con la lógica pura de cálculo de gasto y estado de alerta, actualizar `src/domain/index.ts` y crear tests en `tests/domain/budget-evaluation.test.ts`.
  - [x] **MT-4.4:** Puertos de Aplicación y Errores: Añadida clase `ConflictError` (`code: 'CONFLICT'`) en `src/application/errors.ts`, creados los puertos `CategoryRepository` y `BudgetRepository` en `src/application/ports/` y exportados en el barrel.

## Siguiente micro-tarea
- [ ] **MT-4.5 — Infraestructura: Esquema Drizzle y migración `0001`**: actualizar `src/infrastructure/db/schema.ts` con tablas `categories` y `budgets` y generar la migración Drizzle `0001_*.sql`.

## Notas / Decisiones tomadas
- Se seleccionó `tsx` como runner de desarrollo local (`dev`: `tsx watch src/interfaces/http/server.ts`) por compatibilidad directa con ESM/NodeNext.
- Los tests de integración HTTP usan `fetch` nativo de Node contra `app.listen(0)` para mantener las dependencias mínimas.
- Los importes monetarios se manejan de manera estricta en céntimos enteros positivos (`amountCents: number`, `int().positive()`) para erradicar errores de coma flotante IEEE-754.
- `decimalToCents` descompone las partes entera y decimal en cadena (`string`) y las convierte con `parseInt` y padding, sin multiplicaciones de coma flotante.
- Se eligió `better-sqlite3` con `drizzle-orm` y puertos asíncronos (`Promise<...>`) en `src/application/ports/` para facilitar una futura migración limpia a PostgreSQL.
- `getDb()` en `src/infrastructure/db/client.ts` es perezoso para evitar creación de ficheros SQLite en disco durante tests en memoria (`:memory:`).
- `normalizeCategoryName` colapsa múltiples espacios internos y convierte a minúsculas (`trim().replace(/\s+/g, ' ').toLowerCase()`) para garantizar unicidad y comparaciones limpias sin importar el casing ni espacios accidentales.

