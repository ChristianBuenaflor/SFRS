import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Lock, User, FolderOpen, GraduationCap, BookOpen } from "lucide-react";
import api from "@/lib/api";

interface LoginResponse {
    user: { role: string };
    token: string;
    message?: string;
}

const Login: React.FC = () => {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const navigate = useNavigate();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);

        try {
            const data = await api<LoginResponse>("/login", {
                method: "POST",
                body: { email, password },
            });

            if (!data || !data.token || !data.user) {
                throw new Error("Invalid response from server");
            }

            localStorage.setItem("token", data.token);
            localStorage.setItem("user", JSON.stringify(data.user));

            toast.success("Login successful!");

            if (data.user.role.toLowerCase() === "principal") {
                navigate("/admin/dashboard");
            } else {
                navigate("/dashboard");
            }
        } catch (error: any) {
            console.error(error);
            toast.error(
                error?.message || "Login failed. Please check your credentials."
            );
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex">
            {/* Left Side - Form */}
            <div className="flex-1 flex flex-col justify-center px-8 sm:px-12 lg:px-16 xl:px-24 bg-white">
                <div className="w-full max-w-md mx-auto">
                    {/* Logo */}
                    <div className="mb-12">
                        <div className="flex items-center gap-2">
                            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                                <svg
                                    width="16"
                                    height="16"
                                    viewBox="0 0 16 16"
                                    fill="none"
                                    xmlns="http://www.w3.org/2000/svg"
                                >
                                    <path
                                        d="M2 4L8 2L14 4V9C14 12 11 14 8 14C5 14 2 12 2 9V4Z"
                                        fill="white"
                                    />
                                </svg>
                            </div>
                            <span className="text-blue-600 font-medium">SHEESH</span>
                        </div>
                    </div>

                    <div className="mb-8">
                        <h1 className="text-slate-900 mb-8 text-2xl font-semibold">
                            Sign In
                        </h1>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        {/* Email */}
                        <div className="space-y-2">
                            <label className="text-sm text-slate-700">Email</label>
                            <div className="relative">
                                <div className="absolute left-3 top-1/2 -translate-y-1/2">
                                    <User className="w-4 h-4 text-blue-600" />
                                </div>
                                <Input
                                    type="email"
                                    placeholder="Enter email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="pl-10 h-12 border-slate-300"
                                    required
                                />
                            </div>
                        </div>

                        {/* Password */}
                        <div className="space-y-2">
                            <label className="text-sm text-slate-700">Password</label>
                            <div className="relative">
                                <div className="absolute left-3 top-1/2 -translate-y-1/2">
                                    <Lock className="w-4 h-4 text-slate-400" />
                                </div>
                                <Input
                                    type="password"
                                    placeholder="Enter password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="pl-10 h-12 border-slate-300"
                                    required
                                />
                            </div>
                        </div>

                        {/* Forgot Password */}
                        <div className="flex justify-start">
                            <button
                                type="button"
                                className="text-xs text-slate-500 hover:text-blue-600 transition-colors tracking-wider"
                            >
                                FORGOT PASSWORD?
                            </button>
                        </div>

                        {/* Submit */}
                        <Button
                            type="submit"
                            className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-white"
                            disabled={isLoading}
                        >
                            {isLoading ? "SIGNING IN..." : "SIGN IN"}
                        </Button>

                        {/* Register */}
                        <div className="text-center text-sm text-slate-600 pt-4">
                            Don’t have an account?{" "}
                            <button
                                type="button"
                                onClick={() => navigate("/register")}
                                className="text-blue-600 hover:underline"
                            >
                                Sign up
                            </button>
                        </div>
                    </form>
                </div>
            </div>

            {/* Right Side - Illustration */}
            <div className="hidden lg:flex lg:flex-1 flex-col gap-8 bg-neutral-50 items-center justify-center p-12">
                <div className="relative rotate-5 bg-white shadow-xl size-56 rounded-2xl">
                    <div className="h-full flex items-center">
                        <FolderOpen className="text-blue-600 size-36 m-auto flex" />
                    </div>
                    <div className="absolute size-12 bg-white shadow-2xl -right-2 -top-4 -rotate-20 rounded-lg">
                        <div className="h-full flex items-center">
                            <BookOpen className="text-indigo-600 size-6 m-auto flex" />
                        </div>
                    </div>
                    <div className="absolute size-12 bg-white shadow-2xl -left-2 rotate-20 -bottom-4 rounded-lg">
                        <div className="h-full flex items-center">
                            <GraduationCap className="text-purple-600 size-6 m-auto flex" />
                        </div>
                    </div>
                </div>
                <div className="text-center space-y-1">
                    <p className="text-xl">Welcome to School Repository</p>
                    <p className="text-sm text-gray-500">
                        Organize, manage, and access your educational files with ease
                    </p>
                </div>
            </div>
        </div>
    );
};

export default Login;
