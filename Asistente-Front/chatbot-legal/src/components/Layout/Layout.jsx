import { useNavigate } from "react-router-dom";
import "./styles.css";
export default function Layout({ children }) {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/login");
  };

  return (
    <div className="app-layout">
      <div className="app-header">
        <button className="logout-global" onClick={handleLogout}>
          Cerrar sesión
        </button>
      </div>

      {children}
    </div>
  );
}