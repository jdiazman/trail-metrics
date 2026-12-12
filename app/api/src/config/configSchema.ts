import { z } from 'zod'

/**
 * zod schema validation for raw config
 */
export const appConfigSchema = z.strictObject({
  server: z.strictObject({
    port: z.number().int().min(1).max(65535),
  }),
  clients: z.strictObject({
    strava: z.strictObject({
      clientId: z.string().min(1),
      clientSecret: z.string().min(1),
      refreshToken: z.string().min(1),
      accessToken: z.string().min(1).optional(),
      expiresAt: z.number().int().nonnegative().optional(),
    }),
    garmin: z
      .strictObject({
        apiKey: z.string().min(1),
      })
  }),
  database: z.strictObject({
    host: z.string().min(1),
    port: z.number().int().min(1).max(65535),
    username: z.string().min(1),
    password: z.string().min(1),
    database: z.string().min(1),
  }),
})