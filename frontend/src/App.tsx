import { Suspense, lazy } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import { WindProvider } from './components/WindData'
import RosePage from './pages/RosePage'
import WindsPage from './pages/WindsPage'

const DataPage = lazy(() => import('./pages/DataPage')), ToolsPage = lazy(() => import('./pages/ToolsPage')), StudyPage = lazy(() => import('./pages/StudyPage'))
const QuizPage = lazy(() => import('./pages/QuizPage')), AskPage = lazy(() => import('./pages/AskPage')), InfoPage = lazy(() => import('./pages/InfoPage'))

export default function App() {
  return (
    <WindProvider><Layout><Suspense fallback={<p className="p-3">Apro la pagina...</p>}>
      <Routes>
        <Route path="/" element={<RosePage />} />
        <Route path="/venti/:slug?" element={<WindsPage />} />
        <Route path="/dati" element={<DataPage />} />
        <Route path="/strumenti/:slug?" element={<ToolsPage />} />
        <Route path="/studio/:slug?" element={<StudyPage />} />
        <Route path="/quiz" element={<QuizPage />} />
        <Route path="/chiedi" element={<AskPage />} />
        <Route path="/informazioni" element={<InfoPage />} />
        <Route path="/metodo" element={<Navigate to="/studio/direzioni" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense></Layout></WindProvider>
  )
}
