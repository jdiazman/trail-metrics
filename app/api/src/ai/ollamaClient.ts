import { Ollama } from 'ollama'
import { z } from 'zod'
import { getOllamaConfig } from './ollamaConfig.ts'
import { TRAINING_ANALYST_SYSTEM_PROMPT } from './ollamaPrompts.ts'
import { TrainingAnalysisSchema } from './ollamaModel.ts'

const ollamaConfig = getOllamaConfig()
const ollama = new Ollama({ host: ollamaConfig.baseUrl })

/**
 * Invokes the configured local Ollama model for a training analysis.
 * @param prompt Direct query for the training analyzer
 * @returns 
 */
export async function generateAnalysis(
  prompt: string
): Promise<string> {
  const response = await ollama.chat({
    model: ollamaConfig.model,
    format: z.toJSONSchema(TrainingAnalysisSchema),
    think: false,
    options: { temperature: 0 },
    messages: [
      {
        role: 'system',
        content: TRAINING_ANALYST_SYSTEM_PROMPT,
      },
      {
        role: 'user',
        content: prompt,
      },
    ],
    stream: false,
  })

  return response.message.content
}