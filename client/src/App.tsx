import axios from "axios";
import { useEffect, useState, type ReactNode } from "react";
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import type { User } from "./types/user";
import type { Role } from "./types/auth";
import Sign from "./pages/Sign";
import UserDashboard from "./pages/UserDashboard";
import AdminDashboard from "./pages/AdminDashboard";
import { UserContext } from "./contexts/UserContext";
import { getToken, setToken, clearToken } from "./lib/auth";

const homeFor = (role: Role) => (role === 'ADMIN' ? '/admin' : '/user');

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const check = async () => {
      const token = getToken();
      if (!token) {
        setIsLoading(false);
        return;
      }

      try {
        setToken(token);
        const res = await axios.get('/me');
        setUser(res.data.user);
      } catch (error) {
        clearToken();
        setUser(null);
        console.error(error);
      } finally {
        setIsLoading(false);
      }
    };
    check();
  }, []);

  useEffect(() => {
    const id = axios.interceptors.response.use(
      (res) => res,
      (error) => {
        if (error.response?.status === 401 && getToken()) {
          clearToken();
          setUser(null);
        }
        return Promise.reject(error);
      }
    );
    return () => axios.interceptors.response.eject(id);
  }, []);

  const handleLogout = () => {
    clearToken();
    setUser(null);
  };

  if (isLoading)
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-500">
        Loading...
      </div>
    );

  const guard = (role: Role, page: ReactNode) => {
    if (!user) return <Navigate to="/" replace />;

    if (user.role !== role) return <Navigate to={homeFor(user.role)} replace />;

    return page;
  };

  return (
    <UserContext.Provider value={{ user, setUser, handleLogout }}>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={user ? <Navigate to={homeFor(user.role)} replace /> : <Sign />} />
          <Route path="/admin" element={guard('ADMIN', <AdminDashboard />)} />
          <Route path="/user" element={guard('USER', <UserDashboard />)} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </UserContext.Provider>
  );
}
