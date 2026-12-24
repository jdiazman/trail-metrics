import { useState } from 'react'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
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
      <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}>
        <Stack spacing={1}>
          <Stack
            direction="row"
            spacing={1.5}
            sx={{
              alignItems: 'center',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
            }}
          >
            <Button
              aria-label={isLoading ? 'Fetching…' : 'Refresh activities'}
              disabled={isLoading}
              onClick={handleSync}
              sx={{ minWidth: 40, px: 1 }}
              variant="contained"
            >
              {isLoading
                  ? <CircularProgress color="inherit" size={18} />
                  : <RefreshRounded />}
            </Button>
            <Chip color={details.color} label={details.label} size="small" />
            {details.message && (
              <Typography color="text.secondary" variant="body2">
                {details.message}
              </Typography>
            )}
          </Stack>
          {status.kind === 'error' && (
            <Alert severity="error">{status.message}</Alert>
          )}
        </Stack>
      </CardContent>
    </Card>
  )
}
