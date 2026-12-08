import React, { useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./services/authContext";
import { Layout } from "./components/Layout";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { RiverineBackground } from "./components/RiverineBackground";
import { DashboardPage } from "./dashboard/DashboardPage";
import { PollutionMapPage } from "./maps/PollutionMapPage";
import { DetectionPage } from "./pages/DetectionPage";
import { WaterQualityPage } from "./pages/WaterQualityPage";
import { ReportsGeneratorPage } from "./pages/ReportsGeneratorPage";
import { AssistantPage } from "./pages/AssistantPage";
import { AdminPage } from "./pages/AdminPage";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";

export default function App() {
  const [videoReady, setVideoReady] = useState(false);

  return (
    <AuthProvider>
      <RiverineBackground onVideoReady={() => setVideoReady(true)} />
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route
            path="/*"
            element={
              <Layout videoReady={videoReady}>
                <Routes>
                  <Route path="/" element={<DashboardPage />} />
                  <Route path="/detect" element={<DetectionPage />} />
                  <Route path="/map" element={<PollutionMapPage />} />
                  <Route path="/water-quality" element={<WaterQualityPage />} />
                  <Route path="/reports" element={<ReportsGeneratorPage />} />
                  <Route path="/assistant" element={<AssistantPage />} />
                  <Route
                    path="/admin"
                    element={
                      <ProtectedRoute roles={["admin", "authority"]}>
                        <AdminPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </Layout>
            }
          />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
