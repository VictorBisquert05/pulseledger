# Estado Actual — PulseLedger

- **Fase actual:** Fase 4 — Categorías, presupuestos mensuales y alertas de umbral (en progreso)
- **Último commit:** "feat(http): add budgets routes, monthly evaluation endpoint, and integration tests"
- **Estado del repositorio:** MT-4.12 completada. `typecheck`, `lint` y `test` en verde (150 tests pasando en 21 suites, cubriendo CRUD de presupuestos, filtros, evaluación mensual con divisas mixtas, códigos `201`, `204`, `400`, `404` y `409`).

## Completado
- [x] Definición de producto, stack y arquitectura.
- [x] Creación de `docs/SPEC.md` y `docs/STATE.md`.
- [x] **Fase 0 — Cimientos:**
  - Configuración raíz, calidad y testing, estructura base y servidor Express mínimo.
- [x] **Fase 1 — Dominio:**
  - Primitivas de moneda, entidades `Transaction`, `Subscription`, balance mensual y pruebas unitarias.
- [x] **Fase 2 — Persistencia con SQLite + Drizzle:**
  - Puertos de repositorio, esquema Drizzle inicial, conexión SQLite y tests de repositorios.
- [x] **Fase 3 — API REST (Completada):**
  - Casos de uso, middlewares, routers Express y tests de integración HTTP.
- [x] **Fase 4 — Categorías, presupuestos mensuales y alertas de umbral (en progreso):**
  - [x] **MT-4.1:** Dominio de Categorías (`Category`, `CategoryKindSchema`, `normalizeCategoryName`, `createCategory`).
  - [x] **MT-4.2:** Dominio de Presupuestos (`Budget`, `BudgetAlertStatusSchema`, esquemas y `createBudget`).
  - [x] **MT-4.3:** Dominio: Reglas de evaluación de consumo/alertas (`src/domain/budget-evaluation.ts`).
  - [x] **MT-4.4:** Puertos de Aplicación y Errores (`ConflictError`, `CategoryRepository`, `BudgetRepository`).
  - [x] **MT-4.5:** Infraestructura: Esquema Drizzle y migración `0001`.
  - [x] **MT-4.6:** Infraestructura: Repositorio SQLite de Categorías (`SqliteCategoryRepository` implementando `CategoryRepository`).
  - [x] **MT-4.7:** Infraestructura: Repositorio SQLite de Presupuestos (`SqliteBudgetRepository` implementando `BudgetRepository`).
  - [x] **MT-4.8:** Casos de uso de Categorías (`createCategoryUseCase`, `listCategoriesUseCase`, `getCategoryByIdUseCase`, `updateCategoryUseCase`, `deleteCategoryUseCase` con validación de duplicados y presupuestos asociados).
  - [x] **MT-4.9:** Casos de uso de Presupuestos (`createBudgetUseCase`, `listBudgetsUseCase`, `getBudgetByIdUseCase`, `updateBudgetUseCase`, `deleteBudgetUseCase` con validación de existencia de categoría, unicidad de tupla `(categoryId, yearMonth, currency)`, filtros y borrado).
  - [x] **MT-4.10:** Caso de uso de evaluación de presupuestos mensuales y alertas (`evaluateMonthlyBudgetsUseCase` con filtrado estricto por divisa y tests unitarios).
  - [x] **MT-4.11:** Controladores y Endpoints HTTP de Categorías (CRUD completo en `src/interfaces/http/routes/categories.routes.ts`, integración en `app.ts` y tests de integración HTTP en `tests/interfaces/http/categories.test.ts`).
  - [x] **MT-4.12:** Controladores y Endpoints HTTP de Presupuestos y Alertas (CRUD completo en `src/interfaces/http/routes/budgets.routes.ts`, endpoint `/budgets/evaluation`, integración en `app.ts` y tests de integración HTTP en `tests/interfaces/http/budgets.test.ts`).

## Siguiente micro-tarea
- [ ] **MT-4.13 — Revisión final de Fase 4 y preparación de empaquetado**.

## Notas / Decisiones tomadas
- Se seleccionó `tsx` como runner de desarrollo local (`dev`: `tsx watch src/interfaces/http/server.ts`) por compatibilidad directa con ESM/NodeNext.
- Los tests de integración HTTP usan `fetch` nativo de Node contra `app.listen(0)` para mantener las dependencias mínimas.
- Los importes monetarios se manejan de manera estricta en céntimos enteros positivos (`amountCents: number`, `int().positive()`) para erradicar errores de coma flotante IEEE-754.
- `decimalToCents` descompone las partes entera y decimal en cadena (`string`) y las convierte con `parseInt` y padding, sin multiplicaciones de coma flotante.
- Se eligió `better-sqlite3` con `drizzle-orm` y puertos asíncronos (`Promise<...>`) en `src/application/ports/` para facilitar una futura migración limpia a PostgreSQL.
- `getDb()` en `src/infrastructure/db/client.ts` es perezoso para evitar creación de ficheros SQLite en disco durante tests en memoria (`:memory:`).
- `normalizeCategoryName` colapsa múltiples espacios internos y convierte a minúsculas (`trim().replace(/\s+/g, ' ').toLowerCase()`) para garantizar unicidad y comparaciones limpias sin importar el casing ni espacios accidentales.
- `SqliteCategoryRepository` mapea de forma robusta las entidades de dominio y filas de Drizzle, soportando filtros por `kind`, búsqueda por `normalizedName` y restricciones de unicidad a nivel de base de datos.
- `SqliteBudgetRepository` implementa completamente `BudgetRepository`, soportando creación, búsqueda por ID, búsqueda por tupla `(categoryId, yearMonth, currency)`, listado filtrado por `categoryId`, `yearMonth` o `currency`, actualizaciones, borrado, verificación `existsByCategoryId` y restricción de clave foránea `ON DELETE RESTRICT` con categorías.
- Casos de uso de Categorías implementados en `src/application/use-cases/categories.ts`, exportados a través de `src/application/use-cases/index.ts` y `src/application/index.ts`, con tests unitarios robustos con repositorios en memoria (`InMemoryCategoryRepository`, `InMemoryBudgetRepository`) cubriendo creación, duplicados (`ConflictError` / `409`), filtrado por `kind`, control de borrado bloqueado por presupuestos asociados y casos de no encontrado (`NotFoundError` / `404`).
- Casos de uso de Presupuestos implementados en `src/application/use-cases/budgets.ts`, exportados en `src/application/use-cases/index.ts` y `src/application/index.ts`, con tests unitarios en `tests/application/budgets-use-cases.test.ts` cubriendo creación, validación de existencia de categoría (`NotFoundError` / `404`), unicidad de tupla `(categoryId, yearMonth, currency)` (`ConflictError` / `409`), filtros, actualización con revalidación y borrado.
- Caso de uso de evaluación de presupuestos implementado en `src/application/use-cases/budget-evaluation.ts`, exportado en `src/application/use-cases/index.ts` y `src/application/index.ts`, con tests unitarios en `tests/application/budget-evaluation-use-case.test.ts` cubriendo estados (`ok`, `warning`, `exceeded`), presupuestos sin gasto, divisas mixtas excluidas y categorías sin presupuesto.




