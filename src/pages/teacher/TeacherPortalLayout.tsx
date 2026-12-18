import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  Archive,
  Activity,
  Clock3,
  FolderOpen,
  LayoutDashboard,
  LogOut,
  Settings,
  Share2,
  Star,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import StorageUsageCard from "@/components/StorageUsageCard";
import { toast } from "sonner";

const navigation = [
  { label: "Dashboard", path: "/dashboard", icon: LayoutDashboard, end: true },
  { label: "My Files", path: "/dashboard/my-files", icon: FolderOpen },
  { label: "Shared With Me", path: "/dashboard/shared-with-me", icon: Share2 },
  { label: "Recent Files", path: "/dashboard/recent-files", icon: Clock3 },
  { label: "Activity", path: "/dashboard/activity-logs", icon: Activity },
  { label: "Favorites", path: "/dashboard/favorites", icon: Star },
  { label: "Archives", path: "/dashboard/archives", icon: Archive },
];

const TeacherPortalLayout = () => {
  const navigate = useNavigate();

  const handleLogout = async () => {
    const token = localStorage.getItem("token");
    try {
      if (token) {
        const response = await fetch(
          "https://api-sfrs.slarenasitsolutions.com/public/api/logout",
          { method: "POST", headers: { Authorization: `Bearer ${token}` } },
        );
        if (!response.ok) throw new Error("Server logout failed");
      }
      toast.success("Logged out successfully");
    } catch {
      toast.error("Your local session was cleared, but server logout failed.");
    } finally {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      navigate("/", { replace: true });
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 md:flex">
      <a
        href="#teacher-main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-white focus:px-4 focus:py-2 focus:text-blue-700 focus:shadow"
      >
        Skip to main content
      </a>
      <aside className="border-b bg-white md:sticky md:top-0 md:flex md:h-screen md:w-64 md:shrink-0 md:flex-col md:border-b-0 md:border-r">
        <div className="flex items-center gap-3 px-4 py-4 sm:px-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-700 text-white">
            <FolderOpen aria-hidden="true" className="h-5 w-5" />
          </div>
          <div>
            <p className="font-semibold text-slate-900">SFRS Teacher</p>
            <p className="text-sm text-slate-600">File Repository</p>
          </div>
        </div>
        <nav
          aria-label="Teacher pages"
          className="grid grid-cols-2 gap-1 p-3 md:flex md:flex-1 md:flex-col"
        >
          {navigation.map(({ label, path, icon: Icon, end }) => (
            <NavLink
              key={path}
              to={path}
              end={end}
              className={({ isActive }) =>
                `flex min-h-11 items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
                  isActive
                    ? "bg-primary text-primary-foreground hover:bg-primary/90"
                    : "text-slate-700 hover:bg-accent hover:text-accent-foreground"
                }`
              }
            >
              <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <StorageUsageCard />

        <div className="flex flex-col gap-1 border-t p-3 md:mt-auto">
          <NavLink
            to="/dashboard/settings"
            className={({ isActive }) =>
              `flex min-h-11 items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
                isActive
                  ? "bg-primary text-primary-foreground hover:bg-primary/90"
                  : "text-slate-700 hover:bg-accent hover:text-accent-foreground"
              }`
            }
          >
            <Settings aria-hidden="true" className="h-4 w-4 shrink-0" />
            Settings
          </NavLink>
          <Button
            type="button"
            variant="ghost"
            className="hidden min-h-11 w-full justify-start md:flex"
            onClick={() => void handleLogout()}
          >
            <LogOut aria-hidden="true" className="mr-2 h-4 w-4" />
            Log Out
          </Button>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="flex min-h-16 items-center justify-between gap-3 border-b bg-white px-4 sm:px-6">
          <span className="font-medium text-slate-800">Teacher Workspace</span>
          <div className="flex items-center gap-2">
            <Button asChild variant="outline" className="min-h-11">
              <NavLink to="/resources">Repository Guide</NavLink>
            </Button>
            <Button
              type="button"
              variant="outline"
              className="min-h-11 md:hidden"
              onClick={() => void handleLogout()}
            >
              <LogOut aria-hidden="true" className="mr-2 h-4 w-4" />
              Log Out
            </Button>
          </div>
        </header>
        <div id="teacher-main-content">
          <Outlet />
        </div>
      </div>
    </div>
  );
};

export default TeacherPortalLayout;
