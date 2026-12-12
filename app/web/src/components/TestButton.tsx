
export const TestButton = () => {
  const handleClick = async () => {
    try {
      const response = await fetch('/api/testActivities')
      if (!response.ok) {
        throw new Error(`Request failed with status ${response.status}`)
      }

      if (!response.headers.get('content-type')?.includes('application/json')) {
        throw new Error('Expected the Garmin summary endpoint to return JSON')
      }

      const data = await response.json()
      console.log('User Summary:', data)
    } catch (error) {
      console.error('Error fetching user summary:', error)
    }
  }

  return (
    <button onClick={handleClick}>
      Test Garmin User Summary
    </button>
  )
}