import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import App from './App.jsx'
import { ProgressProvider } from './context/ProgressContext.jsx'
import { ThemeProvider } from './context/ThemeContext.jsx'
import { LanguageProvider } from './context/LanguageContext.jsx'
import { AuthProvider, useAuth } from './context/AuthContext.jsx'
import './styles/tokens.css'
import './styles/arabic-font.css'

function AccountProgress({ children }) {
  const { session, status } = useAuth()
  return <ProgressProvider key={status === 'loading' ? 'loading' : session?.user?.id ?? 'guest'}>{children}</ProgressProvider>
}

const router = createBrowserRouter([{ path: '*', element: <AuthProvider><AccountProgress><App /></AccountProgress></AuthProvider> }])

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ThemeProvider>
      <LanguageProvider>
        <RouterProvider router={router} />
      </LanguageProvider>
    </ThemeProvider>
  </StrictMode>,
)
