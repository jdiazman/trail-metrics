import 'dotenv/config'
import { z } from 'zod'

const ollamaConfigSchema = z.strictObject({
  baseUrl: z.string().url().transform((value) => value.replace(/\/+$/, '')),
  model: z.string().trim().min(1),
})

export const getOllamaConfig = (
  env: Record<string, string | undefined> = process.env,
) =>
  ollamaConfigSchema.parse({
    baseUrl: env.OLLAMA_BASE_URL ?? 'http://localhost:11434',
    model: env.OLLAMA_MODEL ?? 'qwen3:1.7b',
  })
