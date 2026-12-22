<!-- Función de este md: Qué hace el producto (1-2 páginas máx.)-->

# PulseLedger — Especificación v1

## Objetivo
Gestor personal de gastos, ingresos y suscripciones. Permite registrar movimientos puntuales y pagos recurrentes, categorizarlos y controlar presupuestos mensuales sin depender de conexiones bancarias externas.

## Stack Tecnológico
- **Lenguaje / Runtime:** TypeScript (strict) sobre Node.js
- **API:** Express + Zod (validación en fronteras)
- **Persistencia:** SQLite + Drizzle ORM (migrable a PostgreSQL)
- **Testing & Calidad:** Vitest, ESLint, Prettier, Git (Conventional Commits)

## Arquitectura (Clean Architecture ligera)
- `src/domain/`: Entidades y reglas puras de negocio. Sin dependencias externas (ni Express ni Drizzle).
- `src/application/`: Casos de uso y puertos (interfaces de repositorio).
- `src/infrastructure/`: Implementación de BD con Drizzle/SQLite y repositorios.
- `src/interfaces/`: Adaptadores de entrada (HTTP/Express y futuro CLI).

## Alcance MVP (por orden de fases)
1. **Fase 0:** Cimientos del repo, configuración TS/ESLint/Prettier/Vitest y `GET /health`.
2. **Fase 1:** Dominio (`Transaction`, `Subscription`, validaciones Zod y cálculo de balance mensual).
3. **Fase 2:** Persistencia con SQLite + Drizzle (esquema, migración y repositorio CRUD).
4. **Fase 3:** API REST (`/transactions` con filtros y manejo de errores HTTP estándar).
5. **Fase 4:** Categorías, presupuestos mensuales y alertas de umbral.
6. **Fase 5:** CLI básica o UI mínima en React + Vite + Tailwind.
7. **Fase 6:** Docker, GitHub Actions (CI) y README profesional.

## Restricciones para Agentes (Cline)
- Trabajar en micro-tareas (máx. 1–3 archivos por sesión).
- No introducir librerías no acordadas en este documento sin pedir confirmación.
- Toda nueva funcionalidad debe incluir su test correspondiente en Vitest.
- Ignorar `node_modules/`, `dist/`, `.env` y archivos de BD en el contexto.