import { useState } from 'react'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import Divider from '@mui/material/Divider'
import RefreshRounded from '@mui/icons-material/RefreshRounded'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { syncActivities, syncHRVStatus } from './ActivitiesApi.ts'
import { type SyncStatus, statusDetails } from './ActivitiesModel.ts'

interface ActivitySyncCardProps {
  onSyncComplete?: () => void
}

export const ActivitySyncCard = ({
  onSyncComplete,
}: ActivitySyncCardProps) => {
  const [status, setStatus] = useState<SyncStatus>({ kind: 'ready' })
  const details = statusDetails(status)
  const isLoading = status.kind === 'loading'

  const handleSync = async () => {
    setStatus({ kind: 'loading' })

    try {
      const result = await syncActivities()
      await syncHRVStatus()

      setStatus({
        kind: 'success',
        syncedCount: result.syncedCount,
        completedAt: new Date().toLocaleString(),
      })
      onSyncComplete?.()
    } catch (error) {
      console.error('Error syncing Garmin activities:', error)
      setStatus({
        kind: 'error',
        message: error instanceof Error ? error.message : 'Unexpected sync error.',
      })
    }
  }

  return (
    <Card
      variant="outlined"
      sx={{ borderColor: 'divider', borderRadius: 3, boxShadow: 'none' }}
    >
      <CardContent sx={{ p: { xs: 2.5, sm: 3 } }}>
        <Stack spacing={2.5}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={2}
            sx={{
              alignItems: { xs: 'stretch', sm: 'center' },
              justifyContent: 'space-between',
            }}
          >
            <Box>
              <Typography color="primary.main" variant="overline">
                DATA SOURCES
              </Typography>
              <Typography component="h2" variant="h5">
                Activity sync
              </Typography>
              <Typography color="text.secondary" sx={{ mt: 0.5 }} variant="body2">
                Fetch the latest activity data from Garmin.
              </Typography>
            </Box>
            <Button
              disabled={isLoading}
              onClick={handleSync}
              startIcon={
                isLoading
                  ? <CircularProgress color="inherit" size={18} />
                  : <RefreshRounded />
              }
              variant="contained"
            >
              {isLoading ? 'Fetching…' : 'Refresh activities'}
            </Button>
          </Stack>

          <Divider />

          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
            <Chip color={details.color} label={details.label} size="small" />
            <Typography color="text.secondary" variant="body2">
              {details.message}
            </Typography>
          </Stack>

          {status.kind === 'error' && (
            <Alert severity="error">{status.message}</Alert>
          )}
        </Stack>
      </CardContent>
    </Card>
  )
}
