// src/App.tsx
import { BrowserRouter as Router, Routes, Route, useLocation } from "react-router-dom";
import LoginForm from "./components/login/login";
import RegisterForm from "./components/register/register";
import Inicio from "./components/inicio/inicio";
import PrivateRoute from "./components/privateRoute";
import Navbar from "./components/navbar/navbar";
import Juego from "./components/juego/juego";
import Perfil from "./components/perfil/perfil";

function Layout() {
  const location = useLocation();
  // Ocultamos el Navbar en login y register
  const hideNavbar = location.pathname === "/" || location.pathname === "/register";

  return (
    <>
      {!hideNavbar && <Navbar />}
      <Routes>
        <Route path="/" element={<LoginForm />} />
        <Route path="/register" element={<RegisterForm />} />
        <Route
          path="/home"
          element={
            <PrivateRoute>
              <Inicio />
            </PrivateRoute>
          }
        />
        <Route
          path="/game/:id"
          element={
            <PrivateRoute>
              <Juego />
            </PrivateRoute>
          }
        />
         <Route
          path="/profile/:id"
          element={
            <PrivateRoute>
              <Perfil />
            </PrivateRoute>
          }
        />
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <Router>
      <Layout />
    </Router>
  );
}
