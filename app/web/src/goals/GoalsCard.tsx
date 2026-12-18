import { useEffect, useState, type FormEvent } from 'react'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import CircularProgress from '@mui/material/CircularProgress'
import DeleteOutlineRounded from '@mui/icons-material/DeleteOutlineRounded'
import EditOutlined from '@mui/icons-material/EditOutlined'
import IconButton from '@mui/material/IconButton'
import MenuItem from '@mui/material/MenuItem'
import RefreshRounded from '@mui/icons-material/RefreshRounded'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { createGoal, deleteGoal, getGoals, updateGoal } from './GoalsApi.ts'
import type { Goal, GoalInput } from './GoalsSchema.ts'

interface GoalDraft {
  activityCategory: GoalInput['activityCategory']
  metric: GoalInput['metric']
  period: GoalInput['period']
  targetValue: string
  effectiveFrom: string
  effectiveTo: string
}

const currentMonday = (): string => {
  const date = new Date()
  date.setHours(0, 0, 0, 0)
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7))
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

const emptyDraft = (): GoalDraft => ({
  activityCategory: 'running',
  metric: 'distance_m',
  period: 'weekly',
  targetValue: '',
  effectiveFrom: currentMonday(),
  effectiveTo: '',
})

const toGoalInput = (draft: GoalDraft): GoalInput => ({
  activityCategory: draft.activityCategory,
  metric: draft.metric,
  period: draft.period,
  targetValue: Number(draft.targetValue),
  effectiveFrom: draft.effectiveFrom,
  effectiveTo: draft.effectiveTo || null,
})

const categoryLabel = (category: string): string =>
  category.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())

const metricLabel = (metric: Goal['metric']): string => {
  switch (metric) {
    case 'distance_m': return 'Distance'
    case 'elevation_gain_m': return 'Elevation'
    case 'duration_seconds': return 'Duration'
  }
}

const targetLabel = (goal: Goal): string => {
  switch (goal.metric) {
    case 'distance_m': return `${(goal.targetValue / 1000).toLocaleString()} km`
    case 'elevation_gain_m': return `${goal.targetValue.toLocaleString()} m`
    case 'duration_seconds': return `${(goal.targetValue / 3600).toLocaleString()} hr`
  }
}

const dateLabel = (date: string): string =>
  new Date(`${date}T00:00:00`).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })

export const GoalsCard = () => {
  const [goals, setGoals] = useState<Goal[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [draft, setDraft] = useState<GoalDraft>(emptyDraft)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true
    void getGoals()
      .then((loadedGoals) => {
        if (active) setGoals(loadedGoals)
      })
      .catch((error: unknown) => {
        console.error('Error fetching goals:', error)
        if (active) {
          setLoadError(
            error instanceof Error ? error.message : 'Unexpected goal list error.',
          )
        }
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [reloadKey])

  const reloadGoals = () => {
    setIsLoading(true)
    setLoadError(null)
    setReloadKey((key) => key + 1)
  }

  const changeDraft = (field: keyof GoalDraft, value: string) => {
    setDraft((current) => ({ ...current, [field]: value }))
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setIsSaving(true)
    setActionError(null)

    try {
      const input = toGoalInput(draft)
      if (editingId) {
        await updateGoal(editingId, input)
      } else {
        await createGoal(input)
      }
      setDraft(emptyDraft())
      setEditingId(null)
      reloadGoals()
    } catch (error) {
      console.error('Error saving goal:', error)
      setActionError(
        error instanceof Error ? error.message : 'Unexpected goal save error.',
      )
    } finally {
      setIsSaving(false)
    }
  }

  const handleEdit = (goal: Goal) => {
    setEditingId(goal.id)
    setDraft({
      activityCategory: goal.activityCategory,
      metric: goal.metric,
      period: goal.period,
      targetValue: String(goal.targetValue),
      effectiveFrom: goal.effectiveFrom,
      effectiveTo: goal.effectiveTo ?? '',
    })
    setActionError(null)
  }

  const handleDelete = async (goal: Goal) => {
    setIsSaving(true)
    setActionError(null)
    try {
      await deleteGoal(goal.id)
      if (editingId === goal.id) {
        setEditingId(null)
        setDraft(emptyDraft())
      }
      reloadGoals()
    } catch (error) {
      console.error('Error deleting goal:', error)
      setActionError(
        error instanceof Error ? error.message : 'Unexpected goal deletion error.',
      )
    } finally {
      setIsSaving(false)
    }
  }

  const cancelEdit = () => {
    setEditingId(null)
    setDraft(emptyDraft())
    setActionError(null)
  }

  return (
    <Card
      variant="outlined"
      sx={{ borderColor: 'divider', borderRadius: 3, boxShadow: 'none', height: '100%' }}
    >
      <CardContent sx={{ p: { xs: 2.5, sm: 3 } }}>
        <Stack spacing={2.5}>
          <Stack
            direction="row"
            spacing={2}
            sx={{ alignItems: 'center', justifyContent: 'space-between' }}
          >
            <Box>
              <Typography color="primary.main" variant="overline">
                TRAINING
              </Typography>
              <Typography component="h2" variant="h5">
                Goals
              </Typography>
              <Typography color="text.secondary" sx={{ mt: 0.5 }} variant="body2">
                Set and manage your training targets.
              </Typography>
            </Box>
            <IconButton
              aria-label="Reload goals"
              disabled={isLoading}
              onClick={reloadGoals}
              title="Reload goals"
            >
              <RefreshRounded />
            </IconButton>
          </Stack>

          {loadError && <Alert severity="error">{loadError}</Alert>}
          {actionError && <Alert severity="error">{actionError}</Alert>}

          <Box component="form" onSubmit={handleSubmit}>
            <Stack spacing={1.5}>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                <TextField
                  fullWidth
                  label="Activity"
                  onChange={(event) => changeDraft('activityCategory', event.target.value)}
                  select
                  size="small"
                  value={draft.activityCategory}
                >
                  {['running', 'swimming', 'strength_training', 'hiit', 'cycling', 'hiking', 'walking', 'other'].map((value) => (
                    <MenuItem key={value} value={value}>{categoryLabel(value)}</MenuItem>
                  ))}
                </TextField>
                <TextField
                  fullWidth
                  label="Metric"
                  onChange={(event) => changeDraft('metric', event.target.value)}
                  select
                  size="small"
                  value={draft.metric}
                >
                  <MenuItem value="distance_m">Distance (meters)</MenuItem>
                  <MenuItem value="elevation_gain_m">Elevation (meters)</MenuItem>
                  <MenuItem value="duration_seconds">Duration (seconds)</MenuItem>
                </TextField>
              </Stack>

              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                <TextField
                  fullWidth
                  label="Period"
                  onChange={(event) => changeDraft('period', event.target.value)}
                  select
                  size="small"
                  value={draft.period}
                >
                  <MenuItem value="weekly">Weekly</MenuItem>
                  <MenuItem value="monthly">Monthly</MenuItem>
                  <MenuItem value="yearly">Yearly</MenuItem>
                </TextField>
                <TextField
                  fullWidth
                  label="Target value"
                  onChange={(event) => changeDraft('targetValue', event.target.value)}
                  required
                  size="small"
                  slotProps={{ htmlInput: { min: '0.01', step: '0.01' } }}
                  type="number"
                  value={draft.targetValue}
                />
              </Stack>

              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                <TextField
                  fullWidth
                  label="Effective from (Monday)"
                  onChange={(event) => changeDraft('effectiveFrom', event.target.value)}
                  required
                  size="small"
                  slotProps={{ inputLabel: { shrink: true } }}
                  type="date"
                  value={draft.effectiveFrom}
                />
                <TextField
                  fullWidth
                  label="Effective to (optional Monday)"
                  onChange={(event) => changeDraft('effectiveTo', event.target.value)}
                  size="small"
                  slotProps={{ inputLabel: { shrink: true } }}
                  type="date"
                  value={draft.effectiveTo}
                />
              </Stack>

              <Stack direction="row" spacing={1}>
                <Button disabled={isSaving} type="submit" variant="contained">
                  {isSaving
                    ? <CircularProgress color="inherit" size={18} />
                    : editingId ? 'Save goal' : 'Add goal'}
                </Button>
                {editingId && (
                  <Button disabled={isSaving} onClick={cancelEdit} variant="text">
                    Cancel
                  </Button>
                )}
              </Stack>
            </Stack>
          </Box>

          {isLoading && (
            <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
              <CircularProgress size={18} />
              <Typography color="text.secondary" variant="body2">
                Loading goals…
              </Typography>
            </Stack>
          )}
          {!isLoading && !loadError && goals.length === 0 && (
            <Typography color="text.secondary" variant="body2">
              No goals yet. Add a goal above to get started.
            </Typography>
          )}
          {goals.length > 0 && (
            <Stack spacing={1}>
              {goals.map((goal) => (
                <Stack
                  key={goal.id}
                  direction="row"
                  spacing={1}
                  sx={{
                    alignItems: 'center',
                    border: '1px solid',
                    borderColor: 'divider',
                    borderRadius: 2,
                    justifyContent: 'space-between',
                    p: 1.25,
                  }}
                >
                  <Box sx={{ minWidth: 0 }}>
                    <Typography sx={{ fontWeight: 600 }} variant="body2">
                      {categoryLabel(goal.activityCategory)} · {targetLabel(goal)} {goal.period}
                    </Typography>
                    <Typography color="text.secondary" variant="caption">
                      {metricLabel(goal.metric)} · from {dateLabel(goal.effectiveFrom)}
                      {goal.effectiveTo ? ` to ${dateLabel(goal.effectiveTo)}` : ''}
                    </Typography>
                  </Box>
                  <Stack direction="row" spacing={0.25}>
                    <IconButton
                      aria-label={`Edit ${categoryLabel(goal.activityCategory)} goal`}
                      disabled={isSaving}
                      onClick={() => handleEdit(goal)}
                      size="small"
                    >
                      <EditOutlined fontSize="small" />
                    </IconButton>
                    <IconButton
                      aria-label={`Delete ${categoryLabel(goal.activityCategory)} goal`}
                      disabled={isSaving}
                      onClick={() => void handleDelete(goal)}
                      size="small"
                    >
                      <DeleteOutlineRounded fontSize="small" />
                    </IconButton>
                  </Stack>
                </Stack>
              ))}
            </Stack>
          )}
        </Stack>
      </CardContent>
    </Card>
  )
}
