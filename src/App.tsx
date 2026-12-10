import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import BankWorkbench from './pages/bank/Workbench'
import EnterpriseApplyForm from './pages/enterprise/ApplyForm'
import GuarantorTodoList from './pages/guarantor/TodoList'

function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/enterprise" replace />} />
          <Route path="enterprise" element={<EnterpriseApplyForm />} />
          <Route path="guarantor" element={<GuarantorTodoList />} />
          <Route path="bank" element={<BankWorkbench />} />
        </Route>
      </Routes>
    </HashRouter>
  )
}

export default App
