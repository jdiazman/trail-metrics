
export const TestButton = () => {
  const handleClick = async () => {
    try {
      const response = await fetch('/api/garmin/activities/sync', {
        method: 'POST',
      })
      if (!response.ok) {
        throw new Error(`Request failed with status ${response.status}`)
      }

      if (!response.headers.get('content-type')?.includes('application/json')) {
        throw new Error('Expected the Garmin activity sync endpoint to return JSON')
      }

      const data = await response.json()
      console.log('Garmin activity sync:', data)
    } catch (error) {
      console.error('Error syncing Garmin activities:', error)
    }
  }

  return (
    <button onClick={handleClick}>
      Sync Garmin Activities
    </button>
  )
}