import React, { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  Activity,
  Bot,
  Camera,
  Droplets,
  FileText,
  LayoutDashboard,
  LogIn,
  LogOut,
  MapPin,
  Menu,
  ShieldCheck,
  Waves,
  X,
} from "lucide-react";
import { useAuth } from "../services/authContext";

const NAV_ITEMS = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/detect", label: "AI Waste Detection", icon: Camera },
  { to: "/map", label: "Narmada Map", icon: MapPin },
  { to: "/water-quality", label: "Water Quality", icon: Droplets },
  { to: "/reports", label: "PDF Reports", icon: FileText },
  { to: "/assistant", label: "AI Assistant", icon: Bot },
];

export function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const navLinkClass = ({ isActive }) =>
    `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
      isActive
        ? "bg-narmada-700 text-white shadow-sm"
        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
    }`;

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <div className="px-4 py-5 border-b border-slate-200">
        <Link to="/" className="flex items-center gap-2.5" onClick={() => setMobileOpen(false)}>
          <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-narmada-700 to-teal-600 flex items-center justify-center text-white shadow-sm">
            <Waves className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-bold text-slate-900 leading-tight">RiverSentry AI</div>
            <div className="text-[11px] font-medium text-teal-700">Project Narmada • Jabalpur</div>
          </div>
        </Link>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              className={navLinkClass}
              onClick={() => setMobileOpen(false)}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}

        {(user?.role === "admin" || user?.role === "authority") && (
          <NavLink to="/admin" className={navLinkClass} onClick={() => setMobileOpen(false)}>
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>Authority Admin</span>
          </NavLink>
        )}
      </nav>

      <div className="p-3 border-t border-slate-200 bg-slate-50/70">
        {user ? (
          <div className="space-y-2">
            <div className="px-2">
              <div className="text-xs font-semibold text-slate-900 truncate">{user.name}</div>
              <div className="text-[11px] text-slate-500 capitalize flex items-center gap-1">
                <Activity className="h-3 w-3 text-teal-600" />
                {user.role} account
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        ) : (
          <Link
            to="/login"
            onClick={() => setMobileOpen(false)}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-white bg-narmada-700 hover:bg-narmada-900"
          >
            <LogIn className="h-3.5 w-3.5" />
            Sign In / Demo Access
          </Link>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50">
      <aside className="hidden lg:block w-64 bg-white border-r border-slate-200 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/50" onClick={() => setMobileOpen(false)} />
          <div className="relative w-64 max-w-[80vw] bg-white h-full shadow-xl z-10">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 right-3 p-1 text-slate-500 hover:text-slate-900"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebarContent}
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="lg:hidden bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-2">
            <Waves className="h-5 w-5 text-narmada-700" />
            <span className="font-bold text-slate-900 text-sm">RiverSentry AI</span>
          </div>
          <button
            onClick={() => setMobileOpen(true)}
            className="p-1.5 rounded-lg border border-slate-200 text-slate-700"
            aria-label="Open Menu"
          >
            <Menu className="h-5 w-5" />
          </button>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
