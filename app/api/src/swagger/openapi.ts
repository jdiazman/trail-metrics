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
    '/testActivities': {
      get: {
        summary: 'Fetch Garmin activity records',
        parameters: [
          {
            name: 'startDate',
            in: 'query',
            required: false,
            description: 'Inclusive YYYY-MM-DD date; defaults to six days before endDate.',
            schema: { type: 'string', format: 'date' },
          },
          {
            name: 'endDate',
            in: 'query',
            required: false,
            description: 'Inclusive YYYY-MM-DD date; defaults to today in UTC.',
            schema: { type: 'string', format: 'date' },
          },
        ],
        responses: {
          '200': { description: 'Garmin activity records returned' },
          '400': { description: 'Invalid date range' },
        },
      },
    },
  },
}