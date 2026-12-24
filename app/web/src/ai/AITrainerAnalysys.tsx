import { useEffect, useState } from "react"
import type { ReactNode } from "react"
import Alert from "@mui/material/Alert"
import Box from "@mui/material/Box"
import Card from "@mui/material/Card"
import CardContent from "@mui/material/CardContent"
import Chip from "@mui/material/Chip"
import CircularProgress from "@mui/material/CircularProgress"
import Grid from "@mui/material/Grid"
import IconButton from "@mui/material/IconButton"
import Paper from "@mui/material/Paper"
import CheckCircleOutlineRounded from "@mui/icons-material/CheckCircleOutlineRounded"
import RefreshRounded from "@mui/icons-material/RefreshRounded"
import Stack from "@mui/material/Stack"
import Typography from "@mui/material/Typography"
import WarningAmberRounded from "@mui/icons-material/WarningAmberRounded"
import type { AITrainerAnalysys } from "./AITrainerModel.ts"
import { getAITrainerAnalysis } from "./AITrainerApi.ts"

type AITrainerAnalysis =
  | { kind: "loading" }
  | { kind: "loaded"; analysis: AITrainerAnalysys }
  | { kind: "error"; message: string }

type AnalysisChipColor = "default" | "error" | "info" | "success" | "warning"

const statusColors: Record<AITrainerAnalysys["status"], AnalysisChipColor> = {
  ON_TRACK: "success",
  BELOW_TARGET: "warning",
  ABOVE_TARGET: "info",
  IMPROVING: "success",
  DECLINING: "error",
  HIGH_WORKLOAD: "warning",
  INSUFFICIENT_DATA: "default",
}

const confidenceColors: Record<
  AITrainerAnalysys["confidence"],
  AnalysisChipColor
> = {
  low: "warning",
  medium: "info",
  high: "success",
}

const formatLabel = (value: string): string =>
  value
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase())

const formatProgress = (value: number | null): string =>
  value === null ? "None" : `${Math.round(value)}%`

interface QuickGlanceCardProps {
  title: string
  children: ReactNode
}

const QuickGlanceCard = ({ title, children }: QuickGlanceCardProps) => (
  <Paper
    component="section"
    variant="outlined"
    sx={{ borderRadius: 2, height: "100%", minWidth: 0, p: 2 }}
  >
    <Stack spacing={1.5}>
      <Typography color="text.secondary" variant="overline">
        {title}
      </Typography>
      {children}
    </Stack>
  </Paper>
)

interface InsightListProps {
  title: string
  items: string[]
  kind: "strength" | "weakness"
}

const InsightList = ({ title, items, kind }: InsightListProps) => {
  const Icon =
    kind === "strength" ? CheckCircleOutlineRounded : WarningAmberRounded

  return (
    <Paper
      component="section"
      variant="outlined"
      sx={{ borderRadius: 2, height: "100%", p: 2 }}
    >
      <Typography component="h3" sx={{ fontWeight: 600 }} variant="subtitle1">
        {title}
      </Typography>
      {items.length > 0 ? (
        <Stack
          component="ul"
          spacing={1}
          sx={{ listStyle: "none", m: 0, mt: 1, p: 0 }}
        >
          {items.map((item, index) => (
            <Box
              component="li"
              key={`${item}-${index}`}
              sx={{ alignItems: "flex-start", display: "flex", gap: 1 }}
            >
              <Icon color={kind === "strength" ? "success" : "warning"} fontSize="small" />
              <Typography variant="body2">{item}</Typography>
            </Box>
          ))}
        </Stack>
      ) : (
        <Typography color="text.secondary" sx={{ mt: 1 }} variant="body2">
          No {kind === "strength" ? "strengths" : "weaknesses"} identified.
        </Typography>
      )}
    </Paper>
  )
}

interface ActivityWeekCardProps {
  reloadKey: number
}

export const AITrainerAnalysysCard = ({ reloadKey }: ActivityWeekCardProps) => {
  const [state, setState] = useState<AITrainerAnalysis>({ kind: "loading" })
  const [manualReloadKey, setManualReloadKey] = useState(0)

  useEffect(() => {
    let active = true

    void getAITrainerAnalysis()
      .then((analysis) => {
        if (active) setState({ kind: "loaded", analysis })
      })
      .catch((error: unknown) => {
        console.error("Error fetching trainer analysis:", error)
        if (active) {
          setState({
            kind: "error",
            message:
              error instanceof Error
                ? error.message
                : "Unexpected trainer analysis error.",
          })
        }
      })

    return () => {
      active = false
    }
  }, [manualReloadKey, reloadKey])

  return (
    <Card
      variant="outlined"
      sx={{ borderColor: "divider", borderRadius: 3, boxShadow: "none" }}
    >
      <CardContent sx={{ p: { xs: 2.5, sm: 3 } }}>
        <Stack spacing={2}>
          <Stack
            direction="row"
            spacing={2}
            sx={{ alignItems: "center", justifyContent: "space-between" }}
          >
            <Box>
              <Typography color="primary.main" variant="overline">
                AI Trainer Analysis
              </Typography>
              <Typography
                color="text.secondary"
                sx={{ mt: 0.5 }}
                variant="body2"
              >
                AI-powered analysis of this week’s training load in the context
                of the last eight weeks.
              </Typography>
            </Box>
            <IconButton
              aria-label="Reload trainer analysis"
              disabled={state.kind === "loading"}
              onClick={() => {
                setState({ kind: "loading" })
                setManualReloadKey((key) => key + 1)
              }}
              title="Reload analysis"
            >
              <RefreshRounded />
            </IconButton>
          </Stack>

          {state.kind === "loading" && (
            <Stack
              direction="row"
              spacing={1.5}
              sx={{ alignItems: "center", py: 2 }}
            >
              <CircularProgress size={20} />
              <Typography color="text.secondary" variant="body2">
                Loading analysis…
              </Typography>
            </Stack>
          )}

          {state.kind === "error" && (
            <Alert severity="error">{state.message}</Alert>
          )}

          {state.kind === "loaded" && state.analysis && (
            <AITrainerSummary analysis={state.analysis} />
          )}
        </Stack>
      </CardContent>
    </Card>
  )
}

interface AITrainerSummaryProps {
  analysis: AITrainerAnalysys
}

export const AITrainerSummary = ({ analysis }: AITrainerSummaryProps) => {
  return (
    <Stack spacing={2.5}>
      <Grid container spacing={1.5}>
        <Grid size={{ xs: 12, md: 3 }}>
          <QuickGlanceCard title="Status">
            <Chip
              color={statusColors[analysis.status]}
              label={formatLabel(analysis.status)}
              sx={{ alignSelf: "flex-start", fontWeight: 600 }}
            />
          </QuickGlanceCard>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <QuickGlanceCard title="Weekly progress">
            <Stack direction="row" spacing={0.5} sx={{ flexWrap: "wrap" }}>
              <Chip
                label={`Distance · ${formatProgress(analysis.progress.distance)}`}
                size="small"
              />
              <Chip
                label={`Elevation · ${formatProgress(analysis.progress.elevation)}`}
                size="small"
              />
              <Chip
                label={`Activities · ${analysis.progress.activities ?? "None"}`}
                size="small"
              />
            </Stack>
          </QuickGlanceCard>
        </Grid>

        <Grid size={{ xs: 12, md: 3 }}>
          <QuickGlanceCard title="Confidence">
            <Chip
              color={confidenceColors[analysis.confidence]}
              label={formatLabel(analysis.confidence)}
              sx={{ alignSelf: "flex-start", fontWeight: 600 }}
            />
          </QuickGlanceCard>
        </Grid>
      </Grid>

      <Paper
        component="section"
        variant="outlined"
        sx={{
          bgcolor: "action.hover",
          borderRadius: 2,
          p: { xs: 2, sm: 2.5 },
        }}
      >
        <Typography component="h3" sx={{ fontWeight: 600 }} variant="subtitle1">
          Summary
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 1 }} variant="body1">
          {analysis.summary}
        </Typography>
      </Paper>

      {analysis.recommendations.length > 0 && (
        <Paper
          component="section"
          variant="outlined"
          sx={{ borderRadius: 2, p: 2 }}
        >
          <Typography component="h3" sx={{ fontWeight: 600 }} variant="subtitle1">
            Recommendations
          </Typography>
          <Stack
            component="ul"
            spacing={1}
            sx={{ listStyle: "disc", mb: 0, mt: 1, pl: 2.5 }}
          >
            {analysis.recommendations.map((recommendation, index) => (
              <Box component="li" key={`${recommendation}-${index}`}>
                <Typography variant="body2">{recommendation}</Typography>
              </Box>
            ))}
          </Stack>
        </Paper>
      )}

      <Box
        sx={{
          display: "grid",
          gap: 1.5,
          gridTemplateColumns: {
            xs: "minmax(0, 1fr)",
            md: "repeat(2, minmax(0, 1fr))",
          },
        }}
      >
        <InsightList items={analysis.strengths} kind="strength" title="Strengths" />
        <InsightList items={analysis.weaknesses} kind="weakness" title="Weaknesses" />
      </Box>
    </Stack>
  )
}
