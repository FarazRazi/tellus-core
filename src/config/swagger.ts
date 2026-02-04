import { Options } from 'swagger-jsdoc';

export const swaggerOptions: Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Tellus Core API',
      version: '0.0.0',
      description: 'VoIP Telephony Backend - Complete API documentation',
      contact: {
        name: 'Tellus Support',
      },
    },
    servers: [
      {
        url: 'http://localhost:3000',
        description: 'Development server',
      },
    ],
    components: {
      schemas: {
        User: {
          type: 'object',
          required: ['email', 'passwordHash'],
          properties: {
            id: {
              type: 'string',
              format: 'uuid',
              description: 'Unique user identifier',
            },
            email: {
              type: 'string',
              format: 'email',
              description: 'User email address',
            },
            passwordHash: {
              type: 'string',
              description: 'Bcrypt hashed password',
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
              description: 'Account creation timestamp',
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
              description: 'Last update timestamp',
            },
          },
        },
        Extension: {
          type: 'object',
          required: ['extensionNumber', 'sipPassword', 'userId'],
          properties: {
            id: {
              type: 'integer',
              description: 'Extension ID',
            },
            extensionNumber: {
              type: 'string',
              maxLength: 10,
              description: 'Phone extension number (e.g., "1001")',
            },
            sipPassword: {
              type: 'string',
              description: 'SIP authentication password',
            },
            isActive: {
              type: 'boolean',
              description: 'Whether the extension is active',
            },
            userId: {
              type: 'string',
              format: 'uuid',
              description: 'Associated user ID',
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
            },
          },
        },
        CallRecord: {
          type: 'object',
          required: ['callId', 'startTime'],
          properties: {
            id: {
              type: 'integer',
              description: 'Call record ID',
            },
            callId: {
              type: 'string',
              description: 'Unique call identifier from Asterisk',
            },
            sourceNumber: {
              type: 'string',
              description: 'Caller phone number',
            },
            destinationNumber: {
              type: 'string',
              description: 'Called phone number',
            },
            durationSeconds: {
              type: 'integer',
              description: 'Call duration in seconds',
            },
            status: {
              type: 'string',
              enum: ['INITIATED', 'ANSWERED', 'BUSY', 'FAILED', 'COMPLETED'],
              description: 'Call status',
            },
            startTime: {
              type: 'string',
              format: 'date-time',
              description: 'Call start time',
            },
            endTime: {
              type: 'string',
              format: 'date-time',
              description: 'Call end time',
            },
            extensionId: {
              type: 'integer',
              description: 'Associated extension ID',
            },
          },
        },
        HealthStatus: {
          type: 'object',
          properties: {
            status: {
              type: 'string',
              enum: ['healthy', 'degraded', 'unhealthy'],
              description: 'Overall health status',
            },
            timestamp: {
              type: 'string',
              format: 'date-time',
            },
            services: {
              type: 'object',
              properties: {
                database: {
                  type: 'object',
                  properties: {
                    status: { type: 'string' },
                    latency: { type: 'number' },
                  },
                },
                redis: {
                  type: 'object',
                  properties: {
                    status: { type: 'string' },
                    latency: { type: 'number' },
                  },
                },
                rabbitmq: {
                  type: 'object',
                  properties: {
                    status: { type: 'string' },
                  },
                },
                asterisk: {
                  type: 'object',
                  properties: {
                    status: { type: 'string' },
                  },
                },
              },
            },
          },
        },
        ErrorResponse: {
          type: 'object',
          properties: {
            error: {
              type: 'object',
              properties: {
                message: { type: 'string' },
                path: { type: 'string' },
                details: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      field: { type: 'string' },
                      message: { type: 'string' },
                    },
                  },
                },
              },
            },
          },
        },
        SuccessResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' },
            data: { type: 'object' },
          },
        },
      },
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'JWT token for authentication',
        },
      },
    },
    security: [
      {
        bearerAuth: [],
      },
    ],
  },
  apis: [
    './src/routes/*.ts',
  ],
};