import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import OnboardingGuide from './components/OnboardingGuide'
import BankReviewList from './pages/bank/ReviewList'
import EnterpriseApplyForm from './pages/enterprise/ApplyForm'
import GuarantorTodoList from './pages/guarantor/TodoList'
import ApplyDetail from './pages/ApplyDetail'

function App() {
  return (
    <HashRouter>
      <OnboardingGuide />
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/enterprise" replace />} />
          <Route path="enterprise" element={<EnterpriseApplyForm />} />
          <Route path="guarantor" element={<GuarantorTodoList />} />
          <Route path="bank" element={<BankReviewList />} />
          <Route path=":role/apply/:id" element={<ApplyDetail />} />
        </Route>
      </Routes>
    </HashRouter>
  )
}

export default App
