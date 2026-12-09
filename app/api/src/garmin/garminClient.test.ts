import axios, {
  AxiosError,
  AxiosHeaders,
  type AxiosAdapter,
  type InternalAxiosRequestConfig,
} from 'axios'
import { describe, expect, it } from 'vitest'
import { GarminClient } from './garminClient.ts'

describe('GarminClient', () => {
  it('requests a token with the expected URL, headers, and text response type', async () => {
    let requestConfig: InternalAxiosRequestConfig | undefined
    const adapter: AxiosAdapter = async (config) => {
      requestConfig = config
      return {
        data: 'header.payload.signature',
        status: 200,
        statusText: 'OK',
        headers: new AxiosHeaders(),
        config,
      }
    }
    const client = new GarminClient(
      { apiKey: 'api-key-secret' },
      axios.create({ adapter }),
    )

    await expect(client.requestAccessToken()).resolves.toBe('header.payload.signature')
    expect(requestConfig).toMatchObject({
      method: 'post',
      url: 'https://personal.connectapi.garmin.com/personalapitoken-service/personal-api/personal-api-key/token',
      headers: {
        Authorization: 'ApiKey api-key-secret',
        Accept: '*/*',
      },
      responseType: 'text',
    })
  })

  it('propagates token endpoint errors', async () => {
    const adapter: AxiosAdapter = async (config) => {
      const response = {
        data: 'error',
        status: 401,
        statusText: 'Unauthorized',
        headers: new AxiosHeaders(),
        config,
      }
      throw new AxiosError(
        'Request failed with status code 401',
        AxiosError.ERR_BAD_REQUEST,
        config,
        undefined,
        response,
      )
    }
    const client = new GarminClient(
      { apiKey: 'api-key-secret' },
      axios.create({ adapter }),
    )

    await expect(client.requestAccessToken()).rejects.toMatchObject({
      response: { status: 401 },
    })
  })

  it('uses the stored access token for user summary requests', async () => {
    const requestConfigs: InternalAxiosRequestConfig[] = []
    const adapter: AxiosAdapter = async (config) => {
      requestConfigs.push(config)
      return {
        data: config.url?.endsWith('/token')
          ? 'header.payload.signature'
          : { summary: true },
        status: 200,
        statusText: 'OK',
        headers: new AxiosHeaders(),
        config,
      }
    }
    const client = new GarminClient(
      { apiKey: 'api-key-secret' },
      axios.create({ adapter }),
    )

    await client.requestAccessToken()
    await expect(client.getUserSummary()).resolves.toEqual({ summary: true })
    expect(requestConfigs[1]?.headers.get('Authorization')).toBe(
      'Bearer header.payload.signature',
    )
  })
})
