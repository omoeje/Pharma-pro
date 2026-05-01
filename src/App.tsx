import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./AuthContext";
import { SystemProvider } from "./SystemContext";
import { Layout } from "./components/Layout";
import { Login } from "./pages/Login";
import { Dashboard } from "./pages/Dashboard";
import { POS } from "./pages/POS";
import { Inventory } from "./pages/Inventory";
import { StaffManagement } from "./pages/StaffManagement";
import { DatabaseView } from "./pages/DatabaseView";
import { SalesHistory } from "./pages/SalesHistory";

const ProtectedRoute: React.FC<{ children: React.ReactNode; roles?: string[] }> = ({ children, roles }) => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/pos" replace />;
  return <>{children}</>;
};

export default function App() {
  return (
    <AuthProvider>
      <SystemProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route element={<Layout />}>
              <Route path="/" element={<Navigate to="/pos" replace />} />
              <Route 
                path="/dashboard" 
                element={
                  <ProtectedRoute roles={["admin", "super_admin"]}>
                    <Dashboard />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/pos" 
                element={
                  <ProtectedRoute>
                    <POS />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/inventory" 
                element={
                  <ProtectedRoute roles={["admin", "super_admin"]}>
                    <Inventory />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/staff" 
                element={
                  <ProtectedRoute roles={["admin", "super_admin"]}>
                    <StaffManagement />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/sales-history" 
                element={
                  <ProtectedRoute roles={["admin", "super_admin"]}>
                    <SalesHistory />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/database" 
                element={
                  <ProtectedRoute roles={["super_admin"]}>
                    <DatabaseView />
                  </ProtectedRoute>
                } 
              />
            </Route>
          </Routes>
        </BrowserRouter>
      </SystemProvider>
    </AuthProvider>
  );
}
