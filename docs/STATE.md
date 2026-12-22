<!-- Función de este md: Fase actual, último commit, siguiente micro-tarea -->

# Estado Actual — PulseLedger

- **Fase actual:** Fase 1 — Dominio (Fase 0 completada)
- **Último commit:** (pendiente de commit inicial tras cierre de Fase 0)
- **Estado del repositorio:** Cimientos de Fase 0 configurados y validados (`typecheck`, `lint`, `test` y `build` en verde).

## Completado
- [x] Definición de producto, stack y arquitectura.
- [x] Creación de `docs/SPEC.md` y `docs/STATE.md`.
- [x] **Fase 0 — Cimientos:**
  - Configuración raíz (`package.json`, `tsconfig.json`, `.gitignore`, `.clineignore`, `.env.example`).
  - Calidad y testing (`eslint.config.mjs`, `.prettierrc`, `vitest.config.ts`).
  - Estructura base de arquitectura (`src/domain/`, `src/application/`, `src/infrastructure/` con `.gitkeep`, y `src/interfaces/http/`).
  - Servidor Express mínimo (`app.ts`, `server.ts`) con `GET /health` y test de integración en Vitest (`tests/interfaces/http/health.test.ts`).

## Siguiente micro-tarea
- [ ] Iniciar **Fase 1 — Dominio**: planificar y definir las entidades `Transaction` y `Subscription`, sus validaciones con Zod y el cálculo de balance mensual en `src/domain/` con sus tests unitarios en Vitest.

## Notas / Decisiones tomadas
- Se seleccionó `tsx` como runner de desarrollo local (`dev`: `tsx watch src/interfaces/http/server.ts`) por compatibilidad directa con ESM/NodeNext.
- Los tests de integración HTTP usan `fetch` nativo de Node contra `app.listen(0)` para mantener las dependencias mínimas.