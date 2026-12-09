import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import { TestButton } from './components/TestButton.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
    <TestButton />
  </StrictMode>,
)
