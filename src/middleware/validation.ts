import { Request, Response, NextFunction } from 'express';
import Joi, { ObjectSchema } from 'joi';

export interface ValidatedRequest extends Request {
  validatedData?: Record<string, unknown>;
}

export const validateRequest =
  (schema: ObjectSchema) =>
  (req: ValidatedRequest, res: Response, next: NextFunction): void => {
    const { error, value } = schema.validate(req.body, { abortEarly: false });

    if (error) {
      res.status(400).json({
        error: {
          message: 'Validation failed',
          details: error.details.map((detail) => ({
            field: detail.path.join('.'),
            message: detail.message,
          })),
        },
      });
      return;
    }

    req.validatedData = value;
    next();
  };
