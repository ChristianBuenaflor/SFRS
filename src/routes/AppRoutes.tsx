import { useRoutes } from "react-router-dom";
import Login from "@/auth/Login";
import Register from "@/auth/Register";
import { ProtectedRoute } from "@/routes/ProtectedRoutes";

// pages
import TeacherDashboard from "@/teacher/TeacherDashboard";
import AdminDashboard from "@/admin/AdminDashboard";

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
                    <TeacherDashboard />
                </ProtectedRoute>
            ),
        },
        {
            path: "/admin/dashboard",
            element: (
                <ProtectedRoute requireRole="Principal">
                    <AdminDashboard />
                </ProtectedRoute>
            ),
        },
    ]);

    return routes;
};

export default AppRoutes;
