import { describe, expect, it } from 'vitest'
import { getOllamaConfig } from './ollamaConfig.ts'

describe('getOllamaConfig', () => {
  it('uses the local Ollama defaults', () => {
    expect(getOllamaConfig({})).toEqual({
      baseUrl: 'http://localhost:11434',
      model: 'qwen3:1.7b',
    })
  })

  it('reads and validates the environment overrides', () => {
    expect(getOllamaConfig({
      OLLAMA_BASE_URL: 'http://ollama.local:11434/',
      OLLAMA_MODEL: 'qwen3:8b',
    })).toEqual({
      baseUrl: 'http://ollama.local:11434',
      model: 'qwen3:8b',
    })
    expect(() => getOllamaConfig({
      OLLAMA_BASE_URL: 'not-a-url',
      OLLAMA_MODEL: 'qwen3:8b',
    })).toThrow()
  })
})
