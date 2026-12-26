import { Navigate, Route, Routes } from "react-router-dom";
import { RequireAuth } from "./auth";
import { isAdmin } from "./lib/api";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Room from "./pages/Room";
import Vacancies from "./pages/Vacancies";
import Applications from "./pages/Applications";
import Security from "./pages/Security";
import DeleteAccount from "./pages/DeleteAccount";
import Privacy from "./pages/Privacy";

/** The administrator has a page of their own; employers and mentors get the queue. */
function Home() {
  return isAdmin() ? <Security /> : <Dashboard />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      {/* Open to everybody: their addresses go into Google Play Console. */}
      <Route path="/delete-account" element={<DeleteAccount />} />
      <Route path="/privacy" element={<Privacy />} />
      <Route
        path="/"
        element={
          <RequireAuth>
            <Home />
          </RequireAuth>
        }
      />
      <Route
        path="/room/:id"
        element={
          <RequireAuth>
            <Room />
          </RequireAuth>
        }
      />
      <Route
        path="/vacancies"
        element={
          <RequireAuth>
            <Vacancies />
          </RequireAuth>
        }
      />
      <Route
        path="/applications"
        element={
          <RequireAuth>
            <Applications />
          </RequireAuth>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
