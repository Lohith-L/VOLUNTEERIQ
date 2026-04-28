import { BrowserRouter, Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import LandingPage from "./pages/LandingPage";
import VolunteerRegister from "./pages/VolunteerRegister";
import PostTask from "./pages/PostTask";
import MatchResults from "./pages/MatchResults";
import Dashboard from "./pages/Dashboard";
import { Toaster } from "react-hot-toast";

export default function App() {
  return (
    <BrowserRouter>
      <div className="flex flex-col min-h-screen">
        <Navbar />
        <main className="flex-grow">
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/volunteer/register" element={<VolunteerRegister />} />
            <Route path="/org/post-task" element={<PostTask />} />
            <Route path="/matches/:taskId" element={<MatchResults />} />
            <Route path="/dashboard" element={<Dashboard />} />
          </Routes>
        </main>
        <Footer />
        <Toaster position="bottom-right" />
      </div>
    </BrowserRouter>
  );
}
