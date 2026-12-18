import { lazy, Suspense } from "react";
import { useRoutes } from "react-router-dom";
import Login from "@/auth/Login";
import Register from "@/auth/Register";
import { ProtectedRoute } from "@/routes/ProtectedRoutes";
import SettingsPage from "@/pages/SettingsPage";

// pages
import TeacherDashboardPage from "@/pages/teacher/TeacherDashboardPage";
import AdminDashboardPage from "@/pages/admin/AdminDashboardPage";
import ActivityLogsPage from "@/pages/ActivityLogsPage";

const RecentFilesPage = lazy(() => import("@/pages/RecentFilesPage"));
const RepositoryGuidePage = lazy(() => import("@/pages/RepositoryGuidePage"));
const TeacherPortalLayout = lazy(
    () => import("@/pages/teacher/TeacherPortalLayout"),
);
const TeacherCollectionPage = lazy(
    () => import("@/pages/teacher/TeacherCollectionPage"),
);
const AppRoutes = () => {
    const routes = useRoutes([
        // Public routes
        { path: "/", element: <Login /> },
        { path: "/register", element: <Register /> },

        // Teacher routes
        {
            path: "/dashboard",
            element: (
                <ProtectedRoute requireRole="Teacher">
                    <Suspense fallback={<div className="p-8 text-center" role="status">Loading workspace…</div>}>
                        <TeacherPortalLayout />
                    </Suspense>
                </ProtectedRoute>
            ),
            children: [
                { index: true, element: <TeacherCollectionPage page="dashboard" /> },
                { path: "shared-with-me", element: <TeacherCollectionPage page="shared" /> },
                { path: "recent-files", element: <RecentFilesPage /> },
                { path: "activity-logs", element: <ActivityLogsPage /> },
                { path: "favorites", element: <TeacherCollectionPage page="favorites" /> },
                { path: "archives", element: <TeacherCollectionPage page="archives" /> },
                { path: "my-files", element: <TeacherDashboardPage embedded /> },
                { path: "settings", element: <SettingsPage /> },
            ],
        },
        {
            path: "/admin/dashboard",
            element: (
                <ProtectedRoute requireRole="Principal">
                    <AdminDashboardPage />
                </ProtectedRoute>
            ),
        },
        {
            path: "/recent-files",
            element: (
                <ProtectedRoute>
                    <Suspense fallback={<div className="p-8 text-center" role="status">Loading page…</div>}>
                        <RecentFilesPage />
                    </Suspense>
                </ProtectedRoute>
            ),
        },
        {
            path: "/resources",
            element: (
                <ProtectedRoute>
                    <Suspense fallback={<div className="p-8 text-center" role="status">Loading page…</div>}>
                        <RepositoryGuidePage />
                    </Suspense>
                </ProtectedRoute>
            ),
        },
    ]);

    return routes;
};

export default AppRoutes;
