import type { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { AppError, NotFoundError, ValidationError, ConflictError } from '../../../application/errors.js';

interface ErrorResponseBody {
  error: {
    code: string;
    message: string;
    details?: Array<{ path: string; message: string }>;
  };
}

export function notFoundHandler(req: Request, res: Response<ErrorResponseBody>): void {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: `Ruta no encontrada: ${req.method} ${req.originalUrl}`,
    },
  });
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response<ErrorResponseBody>,
  _next: NextFunction
): void {
  void _next;
  // Manejo de errores de sintaxis JSON en request body (Express bodyParser)
  if (
    err instanceof SyntaxError &&
    'status' in err &&
    (err as { status?: number }).status === 400 &&
    'body' in err
  ) {
    res.status(400).json({
      error: {
        code: 'INVALID_JSON',
        message: 'El cuerpo de la petición contiene un JSON malformado.',
      },
    });
    return;
  }

  // ZodError global (por si ocurre validación directa fuera de casos de uso)
  if (err instanceof ZodError) {
    const details = err.issues.map((issue) => ({
      path: issue.path.join('.'),
      message: issue.message,
    }));
    res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Los datos de entrada no son válidos.',
        details,
      },
    });
    return;
  }

  // ValidationError de aplicación
  if (err instanceof ValidationError) {
    res.status(400).json({
      error: {
        code: err.code,
        message: err.message,
        details: err.details,
      },
    });
    return;
  }

  // NotFoundError de aplicación
  if (err instanceof NotFoundError) {
    res.status(404).json({
      error: {
        code: err.code,
        message: err.message,
      },
    });
    return;
  }

  // ConflictError de aplicación (409)
  if (err instanceof ConflictError) {
    res.status(409).json({
      error: {
        code: err.code,
        message: err.message,
      },
    });
    return;
  }

  // Otros AppError personalizados
  if (err instanceof AppError) {
    res.status(400).json({
      error: {
        code: err.code,
        message: err.message,
      },
    });
    return;
  }

  // Error interno no controlado (500)
  console.error('Unhandled internal server error:', err);
  res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: 'Error interno del servidor.',
    },
  });
}



