import { useEffect, useState } from 'react'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import CircularProgress from '@mui/material/CircularProgress'
import IconButton from '@mui/material/IconButton'
import RefreshRounded from '@mui/icons-material/RefreshRounded'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import type { AITrainerAnalysys } from './AITrainerModel.ts'
import { getAITrainerAnalysis } from './AITrainerApi.ts'
import { Chip, Grid } from '@mui/material'

type AITrainerAnalysis =
  | { kind: 'loading' }
  | { kind: 'loaded'; analisys: AITrainerAnalysys }
  | { kind: 'error'; message: string }

interface ActivityWeekCardProps {
  reloadKey: number
}


export const AITrainerAnalysysCard = ({ reloadKey }: ActivityWeekCardProps) => {
  const [state, setState] = useState<AITrainerAnalysis>({ kind: 'loading' })
  const [manualReloadKey, setManualReloadKey] = useState(0)

  useEffect(() => {
    let active = true

    void getAITrainerAnalysis()
      .then((analisys) => {
        if (active) setState({ kind: 'loaded', analisys })
      })
      .catch((error: unknown) => {
        console.error('Error fetching trainer analisys:', error)
        if (active) {
          setState({
            kind: 'error',
            message:
              error instanceof Error
                ? error.message
                : 'Unexpected trainer analisys error.',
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
      sx={{ borderColor: 'divider', borderRadius: 3, boxShadow: 'none' }}
    >
      <CardContent sx={{ p: { xs: 2.5, sm: 3 } }}>
        <Stack spacing={2}>
          <Stack
            direction="row"
            spacing={2}
            sx={{ alignItems: 'center', justifyContent: 'space-between' }}
          >
            <Box>
              <Typography color="primary.main" variant="overline">
                AI Trainer Analisys
              </Typography>
              <Typography color="text.secondary" sx={{ mt: 0.5 }} variant="body2">
                AI powered analisys of the current training load. Focused on current week, checking against last 8 weeks.
              </Typography>
            </Box>
            <IconButton
              aria-label="Reload trainer analisys"
              disabled={state.kind === 'loading'}
              onClick={() => {
                setState({ kind: 'loading' })
                setManualReloadKey((key) => key + 1)
              }}
              title="Reload Analisys"
            >
              <RefreshRounded />
            </IconButton>
          </Stack>

          {state.kind === 'loading' && (
            <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', py: 2 }}>
              <CircularProgress size={20} />
              <Typography color="text.secondary" variant="body2">
                Loading analisys...
              </Typography>
            </Stack>
          )}

          {state.kind === 'error' && (
            <Alert severity="error">{state.message}</Alert>
          )}

          {state.kind === 'loaded' && state.analisys && (
            <AITrainerSummary analisys={state.analisys}/>
          )}
        </Stack>
      </CardContent>
    </Card>
  )
}

interface AITrainerSummaryProps {
  analisys: AITrainerAnalysys
}

export const AITrainerSummary = ( {analisys}: AITrainerSummaryProps) => {
  return (
   <Stack spacing={2}>
      <Stack spacing={1}>
        <Grid>
          <Typography variant="h6">Status</Typography>
           <Chip key={analisys.status} label={analisys.status} />
           <Typography variant="h6">Summary</Typography>
           {analisys.summary}
        </Grid>
        <Grid>
          <Typography variant="h6">Weekly Progress</Typography>
           <Chip key={analisys.progress.activities} label={analisys.progress.activities} />
           <Chip key={analisys.progress.distance} label={analisys.progress.distance} />
           <Chip key={analisys.progress.elevation} label={analisys.progress.elevation} />
        </Grid>
         <Grid spacing={2}>
          <Typography variant="h6">Weaknesses</Typography>
          {analisys.weaknesses.map((weakness) => (
            <Chip key={weakness} label={weakness} />
          ))}
          <Typography variant="h6">Strength</Typography>
          {analisys.strengths.map((strength) => (
            <Chip key={strength} label={strength} />
          ))}
           <Typography variant="h6">Recommendations</Typography>
          {analisys.recommendations.map((recommendation) => (
            <Chip key={recommendation} label={recommendation} />
          ))}
        </Grid>
      </Stack>

      <Stack spacing={1}>
        <Typography variant="h6">Strengths</Typography>
        {/* Add strength items here */}
      </Stack>
    </Stack>
  )
}