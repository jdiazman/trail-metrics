import AppBar from '@mui/material/AppBar'
import Box from '@mui/material/Box'
import Container from '@mui/material/Container'
import Stack from '@mui/material/Stack'
import Toolbar from '@mui/material/Toolbar'
import Typography from '@mui/material/Typography'

export const Header = () => (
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
      </Container>
    </Toolbar>
  </AppBar>
)
