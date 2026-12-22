import { afterEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => {
  const chat = vi.fn()
  const instance = { config: undefined as unknown }
  class MockOllama {
    constructor(config: unknown) {
      instance.config = config
    }

    chat(...args: unknown[]) {
      return chat(...args)
    }
  }

  return {
    chat,
    instance,
    Ollama: MockOllama,
  }
})

vi.mock('ollama', () => ({ Ollama: mocks.Ollama }))

import { generateAnalysis } from './ollamaClient.ts'

afterEach(() => {
  vi.clearAllMocks()
})

describe('generateAnalysis', () => {
  it('uses the local model and requests schema-constrained JSON without thinking', async () => {
    mocks.chat.mockResolvedValue({
      message: { content: '{"summary":"Análisis estable."}' },
    })

    await expect(generateAnalysis('Analyze this training context.')).resolves.toBe(
      '{"summary":"Análisis estable."}',
    )

    expect(mocks.instance.config).toEqual({
      host: 'http://localhost:11434',
    })
    expect(mocks.chat).toHaveBeenCalledWith(expect.objectContaining({
      model: 'qwen3:1.7b',
      format: expect.objectContaining({
        type: 'object',
        properties: expect.objectContaining({
          summary: { type: 'string' },
        }),
      }),
      think: false,
      options: { temperature: 0 },
      stream: false,
    }))
  })
})
