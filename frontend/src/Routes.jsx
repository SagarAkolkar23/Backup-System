import { Routes, Route, Navigate, Outlet } from "react-router-dom";
import Login from "./pages/auth/Login";
import SignUp from "./pages/auth/SignUp";
import AppLayout from "./components/layouts/AppLayout";
import Home from "./pages/home/Index";
import Chatbot from "./pages/chat/Index";
import History from "./pages/history/Index";
import useAuthStore from "./store/useAuthStore";

function RequireAuth() {
  const accessToken = useAuthStore((state) => state.accessToken);

  if (!accessToken) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}

function RedirectIfAuthenticated() {
  const accessToken = useAuthStore((state) => state.accessToken);

  if (accessToken) {
    return <Navigate to="/home" replace />;
  }

  return <Outlet />;
}

function AppRoutes() {
  const accessToken = useAuthStore((state) => state.accessToken);

  return (
    <Routes>
      {/* Authentication routes */}
      <Route element={<RedirectIfAuthenticated />}>
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<SignUp />} />
      </Route>

      {/* Dashboard routes */}
      <Route element={<RequireAuth />}>
        <Route element={<AppLayout />}>
          <Route path="/home" element={<Home />} />
          <Route path="/chatbot" element={<Chatbot />} />
          <Route path="/history" element={<History />} />
        </Route>
      </Route>

      {/* Default route */}
      <Route
        path="/"
        element={<Navigate to={accessToken ? "/home" : "/login"} replace />}
      />

      <Route
        path="*"
        element={<Navigate to={accessToken ? "/home" : "/login"} replace />}
      />
    </Routes>
  );
}

export default AppRoutes;
