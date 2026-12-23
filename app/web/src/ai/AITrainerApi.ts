import type { AITrainerAnalysys } from "./AITrainerModel.ts"

export const getAITrainerAnalysis = async (): Promise<AITrainerAnalysys> => {
  const response = await fetch("/api/ai/analyze/daily", {
    cache: "no-store",
  })
  if (!response.ok) {
    throw new Error(`Trainer analysis request failed with status ${response.status}.`)
  }
  if (!response.headers.get("content-type")?.includes("application/json")) {
    throw new Error("Expected the trainer analysis endpoint to return JSON.")
  }

  return (await response.json()) as AITrainerAnalysys
}
