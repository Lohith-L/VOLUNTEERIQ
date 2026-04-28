import { BrowserRouter, Routes, Route, Navigate, useParams } from "react-router-dom";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import LandingPage from "./pages/LandingPage";
import VolunteerRegister from "./pages/VolunteerRegister";
import PostTask from "./pages/PostTask";
import MatchResults from "./pages/MatchResults";
import CommandCenter from "./pages/CommandCenter";
import VolunteerDashboard from "./pages/VolunteerDashboard";
import LoginPage from "./pages/LoginPage";
import ProtectedRoute from "./components/ProtectedRoute";
import { Toaster } from "react-hot-toast";

function MatchesRedirect() {
  const { taskId } = useParams();
  return <Navigate to={`/ngo/matches/${taskId}`} replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <div className="flex flex-col min-h-screen">
        <Navbar />
        <main className="flex-grow">
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            
            {/* NGO Routes */}
            <Route 
              path="/ngo/dashboard" 
              element={
                <ProtectedRoute requiredRole="ngo">
                  <CommandCenter />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/ngo/post-task" 
              element={
                <ProtectedRoute requiredRole="ngo">
                  <PostTask />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/ngo/matches/:taskId" 
              element={
                <ProtectedRoute requiredRole="ngo">
                  <MatchResults />
                </ProtectedRoute>
              } 
            />

            {/* Volunteer Routes */}
            <Route 
              path="/volunteer/dashboard" 
              element={
                <ProtectedRoute requiredRole="volunteer">
                  <VolunteerDashboard />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/volunteer/register" 
              element={
                <ProtectedRoute requiredRole="volunteer">
                  <VolunteerRegister />
                </ProtectedRoute>
              } 
            />

            {/* Common / Redirects */}
            <Route path="/org/post-task" element={<Navigate to="/ngo/post-task" replace />} />
            <Route path="/matches/:taskId" element={<MatchesRedirect />} />
            <Route path="/command-center" element={<Navigate to="/ngo/dashboard" replace />} />
            <Route path="/dashboard" element={<Navigate to="/login" replace />} />
          </Routes>
        </main>
        <Footer />
        <Toaster position="bottom-right" />
      </div>
    </BrowserRouter>
  );
}

