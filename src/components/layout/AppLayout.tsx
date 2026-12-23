import { NavLink, Outlet } from "react-router-dom";
import { useStorageAdmin } from "../../storage/AdminContext";

export function AppLayout() {
  const { token } = useStorageAdmin();
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">TW</div>
          <div>
            <div className="brand-name">TravelWaste</div>
            <div className="brand-subtitle">Waste Management</div>
          </div>
        </div>

        <nav className="navigation">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `nav-item ${isActive ? "active" : ""}`
            }
          >
            Dashboard
          </NavLink>

          <NavLink
            to="/practices"
            className={({ isActive }) =>
              `nav-item ${isActive ? "active" : ""}`
            }
          >
            Pratiche
          </NavLink>

          <NavLink
            to="/maps"
            className={({ isActive }) =>
              `nav-item ${isActive ? "active" : ""}`
            }
          >
            Mappe
          </NavLink>
          <div className="storage-nav-label">Configurazione</div>
          <NavLink to="/configuration/storage" className={({isActive}) => `nav-item ${isActive?"active":""}`}>Regole di stoccaggio</NavLink>
        </nav>

        <div className="sidebar-footer">
          <div className="user-avatar">{token?"AD":"TW"}</div>
          <div>
            <strong>{token?"Accesso amministrativo":"TravelWaste"}</strong>
            <span>{token?"Temporaneo":"Accesso applicativo"}</span>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <nav className="storage-mobile-nav" aria-label="Navigazione mobile">
          <NavLink end to="/">Home</NavLink><NavLink to="/practices">Pratiche</NavLink><NavLink to="/maps">Mappe</NavLink><NavLink to="/configuration/storage">Regole</NavLink>
        </nav>
        <Outlet />
      </main>
    </div>
  );
}
