import { Routes, Route, Navigate } from "react-router-dom";
import { AppLayout } from "./components/layout/AppLayout";
import DashboardPage from "./pages/DashboardPage";
import LoginPage from "./pages/LoginPage";
import Suppliers from "./pages/admin-panel/Suppliers";
import { AdminPanel } from "./pages/admin-panel/AdminPanel";
import EmployeeStoreMapping from "./pages/admin-panel/EmployeeStoreMapping";
import ManageMaterial from "./pages/admin-panel/ManageMaterial";
import IndentVerifierMapping from "./pages/admin-panel/IndentVerifierMapping";
import EmployeeAdministration from "./pages/admin-panel/EmployeeAdministration";
import UserAdministration from "./pages/admin-panel/UserAdministration";

function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<AppLayout />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
        <Route path="/suppliers" element={<Suppliers />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/admin-panel" element={<AdminPanel />} />
        <Route path="/employee-store-mapping" element={<EmployeeStoreMapping />} />
        <Route path="/manage-material" element={<ManageMaterial />} />
        <Route path="/indent-verifier-mapping" element={<IndentVerifierMapping />} />
        <Route path="/employees" element={<EmployeeAdministration />} />
        <Route path="/users" element={<UserAdministration />} />
      </Route>
    </Routes>
  );
}

export default App;