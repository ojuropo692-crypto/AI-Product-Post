import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import BankWorkbench from './pages/bank/Workbench'
import EnterpriseApplyForm from './pages/enterprise/ApplyForm'
import GuarantorWorkbench from './pages/guarantor/Workbench'

function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/enterprise" replace />} />
          <Route path="enterprise" element={<EnterpriseApplyForm />} />
          <Route path="guarantor" element={<GuarantorWorkbench />} />
          <Route path="bank" element={<BankWorkbench />} />
        </Route>
      </Routes>
    </HashRouter>
  )
}

export default App
