import { Routes, Route } from 'react-router-dom'
import CaseListPage from './pages/CaseListPage'
import CasePage from './pages/CasePage'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<CaseListPage />} />
      <Route path="/case/:caseId" element={<CasePage />} />
    </Routes>
  )
}