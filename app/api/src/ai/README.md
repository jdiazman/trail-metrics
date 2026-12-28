# AI training analysis

This layer builds a training context from PostgreSQL, asks a local Ollama
instance to analyze it, validates the generated result, and returns it as JSON.
Inference uses the Ollama JavaScript SDK; it does not call a hosted AI API.

## Setup

Install and start Ollama, then ensure the configured model is available:

```sh
ollama pull qwen3:1.7b
```

The defaults are:

```dotenv
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=qwen3:1.7b
```

Set either variable in the API process environment to override its default.
The base URL may include a trailing slash.

## Endpoints

The router is mounted at `/ai`:

| Method | Path | Behavior |
| --- | --- | --- |
| `GET` | `/ai/analyze/daily` | Generates a training analysis. |
| `POST` | `/ai/analyze/weekly` | Generates a training analysis. |

Both routes currently use the same weekly context and analysis. A successful
response is the validated analysis object itself; generation or validation
errors return HTTP 500 with a JSON error.

Example:

```sh
curl -sS http://localhost:3000/ai/analyze/daily
```

## Context and calculations

`getTrainingContext` in `ollamaController.ts` assembles:

- The current UTC week, Monday through Sunday.
- Actual distance (metres), elevation (metres), activity count, and duration
  (seconds) for the current week.
- Statistics for the preceding complete week and the eight complete weeks
  before the current week. The eight-week averages include weeks with no
  activity.
- The current week's latest available Garmin `weeklyAvg` and the latest
  available `weeklyAvg` for each of the previous eight weeks. Missing HRV weeks
  are represented as `null`; the historical average uses only weeks with data.
- Up to ten most recent activities.
- Active weekly distance and elevation goals.

Statistics are calculated in SQL/TypeScript before inference. The current goal
schema has no activity-frequency objective, so that objective is `null`;
unconfigured distance or elevation objectives are also `null`.

## Implementation

- `ollamaConfig.ts` reads and validates the Ollama environment settings.
- `trainingQueries.ts` contains the PostgreSQL queries for statistics, goals,
  and recent activities.
- `ollamaController.ts` builds the context and prompt, validates model output
  with `TrainingAnalysisSchema`, and handles the HTTP response.
- `ollamaPrompts.ts` contains the analyst instructions.
- `ollamaClient.ts` sends a schema-constrained, non-streaming request to Ollama.
- `ollamaModel.ts` defines the context and Zod response schema.

Run the AI-layer tests from `app/api`:

```sh
npx vitest run src/ai
```
