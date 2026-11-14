import React, { useState } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { UserInfo, getStoredUser } from "./api/client";
import { Layout } from "./components/Layout";
import { Login } from "./pages/Login";
import { ChatPage } from "./pages/resident/ChatPage";
import { AmenitiesPage } from "./pages/resident/AmenitiesPage";
import { MyBookingsPage } from "./pages/resident/MyBookingsPage";
import { MyTicketsPage } from "./pages/resident/MyTicketsPage";
import { DashboardPage } from "./pages/manager/DashboardPage";
import { BookingsManagePage } from "./pages/manager/BookingsManagePage";
import { TicketsManagePage } from "./pages/manager/TicketsManagePage";
import { ReportsPage } from "./pages/manager/ReportsPage";

export const App: React.FC = () => {
  const [user, setUser] = useState<UserInfo | null>(() => getStoredUser());

  if (!user) {
    return (
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login onLoginSuccess={setUser} />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    );
  }

  return (
    <BrowserRouter>
      <Layout user={user} onUserChange={setUser}>
        <Routes>
          <Route path="/chat" element={<ChatPage user={user} />} />

          {/* Resident Routes */}
          <Route path="/resident/amenities" element={<AmenitiesPage />} />
          <Route path="/resident/bookings" element={<MyBookingsPage />} />
          <Route path="/resident/tickets" element={<MyTicketsPage />} />

          {/* Manager Routes (RBAC enforced both in UI & Backend 403) */}
          <Route
            path="/manager/dashboard"
            element={
              user.role === "manager" ? (
                <DashboardPage />
              ) : (
                <Navigate to="/chat" replace />
              )
            }
          />
          <Route
            path="/manager/bookings"
            element={
              user.role === "manager" ? (
                <BookingsManagePage />
              ) : (
                <Navigate to="/chat" replace />
              )
            }
          />
          <Route
            path="/manager/tickets"
            element={
              user.role === "manager" ? (
                <TicketsManagePage />
              ) : (
                <Navigate to="/chat" replace />
              )
            }
          />
          <Route
            path="/manager/reports"
            element={
              user.role === "manager" ? (
                <ReportsPage />
              ) : (
                <Navigate to="/chat" replace />
              )
            }
          />

          <Route
            path="*"
            element={
              <Navigate
                to={user.role === "manager" ? "/manager/dashboard" : "/chat"}
                replace
              />
            }
          />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
};

