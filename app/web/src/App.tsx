
import { useState } from 'react'
import Box from '@mui/material/Box'
import Container from '@mui/material/Container'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { ActivityWeekCard } from './activities/ActivityWeekCard.tsx'
import { ActivitySyncCard } from './activities/ActivitySyncCard.tsx'
import { Header } from './components/Header.tsx'

function App() {
  const [activityReloadKey, setActivityReloadKey] = useState(0)

  return (
    <Box sx={{ bgcolor: 'background.default', minHeight: '100vh' }}>
      <Header />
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
          <ActivitySyncCard
            onSyncComplete={() => setActivityReloadKey((key) => key + 1)}
          />
          <ActivityWeekCard reloadKey={activityReloadKey} />
        </Stack>
      </Container>
    </Box>
  )
}

export default App