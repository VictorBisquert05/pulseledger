# Estado Actual — PulseLedger

- **Fase actual:** Fase 4 — Categorías, presupuestos mensuales y alertas de umbral (en progreso)
- **Último commit:** feat(infra): add categories and budgets drizzle schema and migration 0001
- **Estado del repositorio:** MT-4.5 completada. `typecheck`, `lint` y `test` en verde (96 tests pasando en 14 suites, incluyendo test de verificación de migraciones `0000` y `0001`).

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
  - [x] **MT-4.5 — Infraestructura: Esquema Drizzle y migración `0001`**: tablas `categories` y `budgets` en `src/infrastructure/db/schema.ts`, migración SQLite `0001_dizzy_magik.sql` generada con éxito y test de verificación de migraciones.

## Siguiente micro-tarea
- [ ] **MT-4.6 — Infraestructura: Repositorio SQLite de Categorías**: implementar `SqliteCategoryRepository` implementando el puerto `CategoryRepository`.

## Notas / Decisiones tomadas
- Se seleccionó `tsx` como runner de desarrollo local (`dev`: `tsx watch src/interfaces/http/server.ts`) por compatibilidad directa con ESM/NodeNext.
- Los tests de integración HTTP usan `fetch` nativo de Node contra `app.listen(0)` para mantener las dependencias mínimas.
- Los importes monetarios se manejan de manera estricta en céntimos enteros positivos (`amountCents: number`, `int().positive()`) para erradicar errores de coma flotante IEEE-754.
- `decimalToCents` descompone las partes entera y decimal en cadena (`string`) y las convierte con `parseInt` y padding, sin multiplicaciones de coma flotante.
- Se eligió `better-sqlite3` con `drizzle-orm` y puertos asíncronos (`Promise<...>`) en `src/application/ports/` para facilitar una futura migración limpia a PostgreSQL.
- `getDb()` en `src/infrastructure/db/client.ts` es perezoso para evitar creación de ficheros SQLite en disco durante tests en memoria (`:memory:`).
- `normalizeCategoryName` colapsa múltiples espacios internos y convierte a minúsculas (`trim().replace(/\s+/g, ' ').toLowerCase()`) para garantizar unicidad y comparaciones limpias sin importar el casing ni espacios accidentales.


