import { useState } from "react";
import { Outlet, NavLink, useLocation, useNavigate } from "react-router-dom";
import { 
  LayoutDashboard, 
  Building2, 
  Users, 
  Menu, 
  X,
  ChevronRight,
  Palette,
  LogOut,
  Mail
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ADMIN } from "@/constants/testIds";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

const navItems = [
  { path: "/admin", label: "Dashboard", icon: LayoutDashboard, testId: ADMIN.dashboardLink },
  { path: "/admin/companies", label: "Aziende", icon: Building2, testId: ADMIN.companiesLink },
  { path: "/admin/registrations", label: "Iscritti", icon: Users, testId: ADMIN.registrationsLink },
  { path: "/admin/customize", label: "Personalizza Form", icon: Palette, testId: "customize-link" },
  { path: "/admin/email", label: "Personalizza Email", icon: Mail, testId: "email-settings-link" },
];

export const AdminLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    toast.success("Logout effettuato");
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-50 bg-white border-b border-slate-200 px-4 py-3">
        <div className="flex items-center justify-between">
          <h1 className="font-heading text-xl font-bold text-slate-900">Promo Admin</h1>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            data-testid={ADMIN.sidebarToggle}
          >
            {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </header>

      <div className="flex">
        {/* Sidebar */}
        <aside
          data-testid={ADMIN.sidebar}
          className={`
            fixed lg:sticky top-0 left-0 z-40
            h-screen w-64 bg-slate-50 border-r border-slate-200
            transform transition-transform duration-200 ease-in-out
            ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
            lg:translate-x-0
          `}
        >
          <div className="p-6 border-b border-slate-200">
            <h1 className="font-heading text-2xl font-bold text-slate-900">Promo Admin</h1>
            <p className="text-sm text-slate-500 mt-1">Gestione Codici Promo</p>
          </div>

          <nav className="p-4 space-y-1">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path || 
                (item.path !== "/admin" && location.pathname.startsWith(item.path));
              
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  data-testid={item.testId}
                  onClick={() => setSidebarOpen(false)}
                  className={`
                    flex items-center gap-3 px-4 py-3 rounded-lg
                    transition-all duration-200
                    ${isActive 
                      ? "bg-black text-white" 
                      : "text-slate-700 hover:bg-slate-200"
                    }
                  `}
                >
                  <item.icon className="h-5 w-5" />
                  <span className="font-medium">{item.label}</span>
                  {isActive && <ChevronRight className="h-4 w-4 ml-auto" />}
                </NavLink>
              );
            })}
          </nav>

          <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-slate-200 space-y-3">
            <div className="text-sm text-slate-600 px-2">
              {user?.email}
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 text-sm text-slate-500 hover:text-red-600 transition-colors w-full px-2"
              data-testid="logout-button"
            >
              <LogOut className="h-4 w-4" />
              Esci
            </button>
            <NavLink
              to="/"
              className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-900 transition-colors px-2"
            >
              <ChevronRight className="h-4 w-4 rotate-180" />
              Vai al Form Pubblico
            </NavLink>
          </div>
        </aside>

        {/* Overlay for mobile */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 bg-black/20 z-30 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Main Content */}
        <main className="flex-1 min-h-screen lg:ml-0">
          <div className="p-6 lg:p-10">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
