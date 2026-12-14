
import { useEffect, useState } from 'react'
import Box from '@mui/material/Box'
import Container from '@mui/material/Container'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { ActivitySyncCard } from './activities/ActivitySyncCard.tsx'
import { Header } from './components/Header.tsx'

function App() {
  const [apiStatus, setApiStatus] = useState<'checking' | 'online' | 'unavailable'>('checking')

  useEffect(() => {
    const fetchApiStatus = async () => {
      try {
        const response = await fetch(`/api/health`)
        if (!response.ok) {
          throw new Error(`API health check failed with status ${response.status}.`)
        }

        const data: unknown = await response.json()
        if (
          typeof data !== 'object' ||
          data === null ||
          !('status' in data) ||
          data.status !== 'ok'
        ) {
          throw new Error('API health check returned an unexpected response.')
        }

        setApiStatus('online')
      } catch (error) {
        console.error('Error fetching API status:', error)
        setApiStatus('unavailable')
      }
    }

    void fetchApiStatus()
  }, [])

  return (
    <Box sx={{ bgcolor: 'background.default', minHeight: '100vh' }}>
      <Header apiStatus={apiStatus} />
      <Container component="main" maxWidth="lg" sx={{ py: { xs: 4, md: 6 } }}>
        <Stack spacing={3}>
          <Box>
            <Typography component="h1" sx={{ fontWeight: 700 }} variant="h4">
              Dashboard
            </Typography>
            <Typography color="text.secondary" sx={{ mt: 0.75 }} variant="body1">
              An overview of your training activity.
            </Typography>
          </Box>
          <ActivitySyncCard />
        </Stack>
      </Container>
    </Box>
  )
}

export default App