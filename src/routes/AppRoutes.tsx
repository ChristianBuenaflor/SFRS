import { useRoutes } from "react-router-dom";
import Login from "@/auth/Login";
import Register from "@/auth/Register";
import { ProtectedRoute } from "@/routes/ProtectedRoutes";

// pages
import TeacherDashboardPage from "@/pages/teacher/TeacherDashboardPage";
import AdminDashboardPage from "@/pages/admin/AdminDashboardPage";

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
                    <TeacherDashboardPage />
                </ProtectedRoute>
            ),
        },
        {
            path: "/admin/dashboard",
            element: (
                <ProtectedRoute requireRole="Principal">
                    <AdminDashboardPage />
                </ProtectedRoute>
            ),
        },
    ]);

    return routes;
};

export default AppRoutes;
