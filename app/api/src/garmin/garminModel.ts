export interface GarminClientConfig {
  apiKey: string
}

export type GarminTokenResponse = Record<string, unknown> | string
