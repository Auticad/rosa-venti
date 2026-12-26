import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import InfoPage from './pages/InfoPage'
import MethodPage from './pages/MethodPage'
import RosePage from './pages/RosePage'
import WindsPage from './pages/WindsPage'

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<RosePage />} />
        <Route path="/venti/:slug?" element={<WindsPage />} />
        <Route path="/metodo" element={<MethodPage />} />
        <Route path="/informazioni" element={<InfoPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  )
}
