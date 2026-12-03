import { lazy, Suspense } from 'react'
import { usePublishedCatalog } from './lib/catalogRuntime.js'
import { Navigate, Route, Routes } from 'react-router-dom'
import { useMessages } from './context/LanguageContext.jsx'
import { StateMessage } from './components/StateMessage/StateMessage.jsx'
import { AppShell } from './components/AppShell/AppShell.jsx'
import { LandingPage } from './pages/LandingPage/LandingPage.jsx'
import { TracksPage } from './pages/TracksPage/TracksPage.jsx'
import { DiscoveryPage } from './pages/DiscoveryPage/DiscoveryPage.jsx'
import { DiscoveryResultPage } from './pages/DiscoveryResultPage/DiscoveryResultPage.jsx'
import { LegacyRoadmapPage, MainTrackPage, SpecializationRoute } from './pages/SpecializationsPage/SpecializationsPage.jsx'
import { specializationRoute } from './lib/trackRoutes.js'
import { StandardRoadmapRoute } from './pages/RoadmapPage/LearningRoute.jsx'
import { DashboardPage } from './pages/DashboardPage/DashboardPage.jsx'
import { NotFoundPage } from './pages/NotFoundPage/NotFoundPage.jsx'
import { RouteResources } from './i18n/RouteResources.jsx'

const landingResources = ['landing']
const aboutResources = ['about']
const AboutPage = lazy(() => import('./pages/AboutPage/AboutPage.jsx'))
const AuthPage = lazy(() => import('./pages/AuthPage/AuthPage.jsx'))
const AdminPage = lazy(() => import('./pages/AdminPage/AdminPage.jsx'))
const authResources = ['auth']
const adminResources = ['admin']

function AuthRoute({ reset = false }) {
  const { t } = useMessages('common')
  return <RouteResources namespaces={authResources}><Suspense fallback={<StateMessage title={t('loading')} />}><AuthPage reset={reset} /></Suspense></RouteResources>
}
function AdminRoute() {
  const { t } = useMessages('common')
  return <RouteResources namespaces={adminResources}><Suspense fallback={<StateMessage title={t('loading')} />}><AdminPage /></Suspense></RouteResources>
}

function AboutRoute() {
  const { t } = useMessages('common')
  return (
    <RouteResources namespaces={aboutResources}>
      <Suspense fallback={<StateMessage title={t('loading')} />}>
        <AboutPage />
      </Suspense>
    </RouteResources>
  )
}
const tracksResources = ['catalog']
const catalogResources = ['catalog', 'learning']
const discoveryResources = ['discovery']
const learningResources = ['learning']
const quizResources = ['learning', 'quiz']
const specializationQuizResources = ['catalog', 'learning', 'quiz']

const retiredSoftwareEngineeringStages = {
  'cs-fundamentals': 'programming-fundamentals',
  'architecture-basics': 'se-mindset',
  'agile-delivery': 'se-mindset',
  'quality-ops': 'devops-deployment',
}

const retiredRoadmapStages = {
  'ui-ux': {
    'research-flows': 'ux-foundations',
    wireframes: 'ui-systems',
  },
  'mobile-flutter': {
    'layouts-widgets': 'flutter-intro',
  },
}

export default function App() {
  usePublishedCatalog()
  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<RouteResources namespaces={landingResources}><LandingPage /></RouteResources>} />
        <Route path="/about" element={<AboutRoute />} />
        <Route path="/auth" element={<AuthRoute />} />
        <Route path="/auth/reset" element={<AuthRoute reset />} />
        <Route path="/admin" element={<AdminRoute />} />
        <Route path="/tracks" element={<RouteResources namespaces={tracksResources}><TracksPage /></RouteResources>} />
        <Route path="/discover" element={<RouteResources namespaces={discoveryResources}><DiscoveryPage /></RouteResources>} />
        <Route path="/discover/result" element={<RouteResources namespaces={discoveryResources}><DiscoveryResultPage /></RouteResources>} />
        <Route path="/tracks/:trackId" element={<RouteResources namespaces={catalogResources}><MainTrackPage /></RouteResources>} />
        <Route path="/tracks/:trackId/legacy" element={<RouteResources namespaces={learningResources}><LegacyRoadmapPage /></RouteResources>} />
        <Route path={specializationRoute} element={<RouteResources namespaces={catalogResources}><SpecializationRoute /></RouteResources>} />
        <Route path={`${specializationRoute}/stages/:stageId`} element={<RouteResources namespaces={catalogResources}><SpecializationRoute view="stage" /></RouteResources>} />
        <Route path={`${specializationRoute}/stages/:stageId/quiz`} element={<RouteResources namespaces={specializationQuizResources}><SpecializationRoute view="quiz" /></RouteResources>} />
        <Route
          path="/tracks/frontend/stages/react-routing"
          element={<Navigate to="/tracks/frontend/stages/react-basics" replace />}
        />
        <Route
          path="/tracks/frontend/stages/react-routing/quiz"
          element={<Navigate to="/tracks/frontend/stages/react-basics/quiz" replace />}
        />
        <Route
          path="/tracks/frontend/stages/frontend-polish"
          element={<Navigate to="/tracks/frontend/stages/react-basics" replace />}
        />
        <Route
          path="/tracks/frontend/stages/frontend-polish/quiz"
          element={<Navigate to="/tracks/frontend/stages/react-basics/quiz" replace />}
        />
        {Object.entries(retiredSoftwareEngineeringStages).flatMap(([retired, replacement]) =>
          ['', '/quiz'].map((suffix) => {
            const path = `/tracks/software-engineering/stages/${retired}${suffix}`
            return (
              <Route
                key={path}
                path={path}
                element={<Navigate to={`/tracks/software-engineering/stages/${replacement}`} replace />}
              />
            )
          }),
        )}
        {Object.entries(retiredRoadmapStages).flatMap(([trackId, stages]) =>
          Object.entries(stages).flatMap(([retired, replacement]) =>
            ['', '/quiz'].map((suffix) => {
              const base = `/tracks/${trackId}/stages/`
              const path = base + retired + suffix
              return (
                <Route
                  key={path}
                  path={path}
                  element={<Navigate to={base + replacement + suffix} replace />}
                />
              )
            }),
          ),
        )}
        <Route path="/tracks/:trackId/stages/:stageId" element={<RouteResources namespaces={learningResources}><StandardRoadmapRoute view="stage" /></RouteResources>} />
        <Route path="/tracks/:trackId/stages/:stageId/quiz" element={<RouteResources namespaces={quizResources}><StandardRoadmapRoute view="quiz" /></RouteResources>} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/home" element={<Navigate to="/" replace />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </AppShell>
  )
}
