export const openApiSpec = {
  openapi: '3.1.0',
  info: {
    title: 'Trail Metrics API',
    version: '0.1.0',
    description: 'Placeholder API documentation',
  },
  servers: [{ url: '/' }],
  paths: {
    '/health': {
      get: {
        summary: 'Check API health',
        responses: {
          '200': { description: 'API is healthy' },
        },
      },
    },
    '/testSummary': {
      get: {
        summary: 'Get the user summary',
        responses: {
          '200': { description: 'User summary returned' },
        },
      },
    },
  },
}