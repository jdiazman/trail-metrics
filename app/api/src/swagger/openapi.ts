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
    '/activities/current-week': {
      get: {
        summary: 'List activities from the current UTC week',
        responses: {
          '200': { description: 'Current-week activity summaries returned' },
          '500': { description: 'Activity query failed' },
        },
        '/goals': {
          get: {
            summary: 'List training goals',
            responses: {
              '200': { description: 'Goals returned' },
              '500': { description: 'Goal query failed' },
            },
          },
          post: {
            summary: 'Create a training goal',
            responses: {
              '201': { description: 'Goal created' },
              '400': { description: 'Invalid goal' },
              '409': { description: 'Goal version already exists' },
              '500': { description: 'Goal creation failed' },
            },
          },
        },
        '/goals/{id}': {
          put: {
            summary: 'Update a training goal',
            parameters: [{
              name: 'id',
              in: 'path',
              required: true,
              schema: { type: 'integer' },
            }],
            responses: {
              '200': { description: 'Goal updated' },
              '400': { description: 'Invalid goal or id' },
              '404': { description: 'Goal not found' },
              '409': { description: 'Goal version already exists' },
              '500': { description: 'Goal update failed' },
            },
          },
          delete: {
            summary: 'Delete a training goal',
            parameters: [{
              name: 'id',
              in: 'path',
              required: true,
              schema: { type: 'integer' },
            }],
            responses: {
              '204': { description: 'Goal deleted' },
              '400': { description: 'Invalid goal id' },
              '404': { description: 'Goal not found' },
              '500': { description: 'Goal deletion failed' },
            },
          },
        },
      },
    },
    '/garmin/activities/sync': {
      post: {
        summary: 'Fetch and store Garmin activity records',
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
          '200': { description: 'Garmin activities synced' },
          '400': { description: 'Invalid date range' },
          '500': { description: 'Activity sync failed' },
        },
      },
    },
  },
}