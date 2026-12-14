import { useEffect, useState } from 'react'
import Accordion from '@mui/material/Accordion'
import AccordionDetails from '@mui/material/AccordionDetails'
import AccordionSummary from '@mui/material/AccordionSummary'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import CircularProgress from '@mui/material/CircularProgress'
import ExpandMoreRounded from '@mui/icons-material/ExpandMoreRounded'
import IconButton from '@mui/material/IconButton'
import RefreshRounded from '@mui/icons-material/RefreshRounded'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { getCurrentWeekActivities } from './ActivitiesApi.ts'
import type { ActivitySummary } from './ActivitiesModel.ts'

type ActivityListState =
  | { kind: 'loading' }
  | { kind: 'loaded'; activities: ActivitySummary[] }
  | { kind: 'error'; message: string }

interface ActivityWeekCardProps {
  reloadKey: number
}

const formatCategory = (category: string): string =>
  category.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())

const formatDate = (date: string): string =>
  new Date(date).toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })

const formatDistance = (distanceM: number | null): string =>
  distanceM === null ? '—' : `${(distanceM / 1000).toFixed(2)} km`

const formatDuration = (durationSeconds: number | null): string => {
  if (durationSeconds === null) return '—'
  const totalMinutes = Math.floor(durationSeconds / 60)
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  return hours > 0 ? `${hours}h ${minutes}m` : `${minutes} min`
}

const ActivityMetric = ({ label, value }: { label: string; value: string }) => (
  <Box>
    <Typography color="text.secondary" variant="caption">
      {label}
    </Typography>
    <Typography variant="body2" sx={{ fontWeight: 600 }}>
      {value}
    </Typography>
  </Box>
)

export const ActivityWeekCard = ({ reloadKey }: ActivityWeekCardProps) => {
  const [state, setState] = useState<ActivityListState>({ kind: 'loading' })
  const [manualReloadKey, setManualReloadKey] = useState(0)

  useEffect(() => {
    let active = true

    void getCurrentWeekActivities()
      .then((activities) => {
        if (active) setState({ kind: 'loaded', activities })
      })
      .catch((error: unknown) => {
        console.error('Error fetching current-week activities:', error)
        if (active) {
          setState({
            kind: 'error',
            message:
              error instanceof Error
                ? error.message
                : 'Unexpected activity list error.',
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
                THIS WEEK
              </Typography>
              <Typography component="h2" variant="h5">
                Activities
              </Typography>
              <Typography color="text.secondary" sx={{ mt: 0.5 }} variant="body2">
                Monday through Sunday, in your current UTC week.
              </Typography>
            </Box>
            <IconButton
              aria-label="Reload current-week activities"
              disabled={state.kind === 'loading'}
              onClick={() => {
                setState({ kind: 'loading' })
                setManualReloadKey((key) => key + 1)
              }}
              title="Reload activities"
            >
              <RefreshRounded />
            </IconButton>
          </Stack>

          {state.kind === 'loading' && (
            <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', py: 2 }}>
              <CircularProgress size={20} />
              <Typography color="text.secondary" variant="body2">
                Loading activities…
              </Typography>
            </Stack>
          )}

          {state.kind === 'error' && (
            <Alert severity="error">{state.message}</Alert>
          )}

          {state.kind === 'loaded' && state.activities.length === 0 && (
            <Typography color="text.secondary" sx={{ py: 1 }} variant="body2">
              No activities recorded for this week.
            </Typography>
          )}

          {state.kind === 'loaded' && state.activities.length > 0 && (
            <Stack spacing={0.75}>
              {state.activities.map((activity) => (
                <Accordion
                  disableGutters
                  elevation={0}
                  key={`${activity.provider}:${activity.providerActivityId}`}
                  sx={{
                    '&:before': { display: 'none' },
                    border: '1px solid',
                    borderColor: 'divider',
                    borderRadius: '8px !important',
                  }}
                >
                  <AccordionSummary expandIcon={<ExpandMoreRounded />}>
                    <Stack
                      direction={{ xs: 'column', sm: 'row' }}
                      spacing={{ xs: 0.5, sm: 2 }}
                      sx={{
                        alignItems: { xs: 'flex-start', sm: 'center' },
                        justifyContent: 'space-between',
                        pr: 1,
                        width: '100%',
                      }}
                    >
                      <Box>
                        <Typography sx={{ fontWeight: 600 }} variant="body1">
                          {formatCategory(activity.activityCategory)}
                        </Typography>
                        <Typography color="text.secondary" variant="caption">
                          {formatDate(activity.startedAt)}
                        </Typography>
                      </Box>
                      <Typography color="text.secondary" variant="body2">
                        {formatDistance(activity.distanceM)}
                      </Typography>
                    </Stack>
                  </AccordionSummary>
                  <AccordionDetails>
                    <Stack
                      direction={{ xs: 'column', sm: 'row' }}
                      spacing={{ xs: 1.5, sm: 4 }}
                    >
                      <ActivityMetric
                        label="Distance"
                        value={formatDistance(activity.distanceM)}
                      />
                      <ActivityMetric
                        label="Duration"
                        value={formatDuration(activity.durationSeconds)}
                      />
                      <ActivityMetric
                        label="Elevation"
                        value={
                          activity.elevationGainM === null
                            ? '—'
                            : `${activity.elevationGainM.toFixed(0)} m`
                        }
                      />
                      <ActivityMetric
                        label="Source"
                        value={
                          activity.sourceActivityType
                            ? formatCategory(activity.sourceActivityType)
                            : formatCategory(activity.provider)
                        }
                      />
                    </Stack>
                  </AccordionDetails>
                </Accordion>
              ))}
            </Stack>
          )}
        </Stack>
      </CardContent>
    </Card>
  )
}
