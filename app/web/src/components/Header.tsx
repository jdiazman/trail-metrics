import AppBar from '@mui/material/AppBar'
import Box from '@mui/material/Box'
import Chip from '@mui/material/Chip'
import Container from '@mui/material/Container'
import Stack from '@mui/material/Stack'
import Toolbar from '@mui/material/Toolbar'
import Typography from '@mui/material/Typography'

interface HeaderProps {
  apiStatus: 'checking' | 'online' | 'unavailable'
}

export const Header = ({ apiStatus }: HeaderProps) => (
  <AppBar position="static" elevation={0}>
    <Toolbar disableGutters sx={{ minHeight: 72 }}>
      <Container
        maxWidth="lg"
        sx={{
          alignItems: 'center',
          display: 'flex',
          justifyContent: 'space-between',
        }}
      >
        <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
          <Box
            sx={{
              alignItems: 'center',
              bgcolor: 'common.white',
              borderRadius: 2,
              display: 'flex',
              height: 40,
              justifyContent: 'center',
              overflow: 'hidden',
              width: 40,
            }}
          >
            <Box
              component="img"
              src="/tm-logo.png"
              alt="Trail Metrics logo"
              sx={{ display: 'block', height: 40, width: 40 }}
            />
          </Box>
          <Typography component="span" sx={{ fontWeight: 700 }} variant="h6">
            Trail Metrics
          </Typography>
        </Stack>
        <Chip
          label={`API ${apiStatus}`}
          size="small"
          sx={{
            borderColor: 'rgba(255, 255, 255, 0.45)',
            color: 'common.white',
            textTransform: 'capitalize',
          }}
          variant="outlined"
        />
      </Container>
    </Toolbar>
  </AppBar>
)
