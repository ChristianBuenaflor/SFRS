import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Lock, User, Mail, FolderOpen, GraduationCap, BookOpen } from "lucide-react";

interface RegisterResponse {
    message: string;
    user?: any;
}

const Register: React.FC = () => {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const navigate = useNavigate();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (password !== confirmPassword) {
            toast.error("Passwords do not match");
            return;
        }

        if (password.length < 6) {
            toast.error("Password must be at least 6 characters");
            return;
        }

        setIsLoading(true);

        try {
            const response = await api<RegisterResponse>("/create/users", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    full_name: name,
                    email,
                    password,
                    password_confirmation: confirmPassword,
                    role: "Teacher",
                }),
            });


            toast.success(response.message || "Registration successful!");
            navigate("/");
        } catch (error: any) {
            toast.error(error.message || "Registration failed. Please try again.");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex flex-col lg:flex-row">
            {/* Left Side - Form */}
            <div className="flex-1 flex flex-col justify-center px-8 sm:px-12 lg:px-16 xl:px-24 bg-white py-10">
                <div className="w-full max-w-md mx-auto">
                    <div className="mb-8">
                        <h1 className="text-slate-900 mb-2 text-2xl font-semibold">Create Account</h1>
                        <p className="text-sm text-slate-600">Join the school repository system</p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div className="space-y-2">
                            <label className="text-sm text-slate-700">Full Name</label>
                            <div className="relative">
                                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-600" />
                                <Input
                                    type="text"
                                    placeholder="John Doe"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    className="pl-10 h-12 border-slate-300"
                                    required
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm text-slate-700">Email</label>
                            <div className="relative">
                                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-600" />
                                <Input
                                    type="email"
                                    placeholder="your.email@school.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="pl-10 h-12 border-slate-300"
                                    required
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm text-slate-700">Password</label>
                            <div className="relative">
                                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                <Input
                                    type="password"
                                    placeholder="Enter Password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="pl-10 h-12 border-slate-300"
                                    required
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm text-slate-700">Confirm Password</label>
                            <div className="relative">
                                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                <Input
                                    type="password"
                                    placeholder="Confirm Password"
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    className="pl-10 h-12 border-slate-300"
                                    required
                                />
                            </div>
                        </div>

                        <Button
                            type="submit"
                            className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-white mt-6"
                            disabled={isLoading}
                        >
                            {isLoading ? "CREATING ACCOUNT..." : "CREATE ACCOUNT"}
                        </Button>

                        <div className="text-center text-sm text-slate-600 pt-4">
                            Already have an account?{" "}
                            <button
                                type="button"
                                onClick={() => navigate("/")}
                                className="text-blue-600 hover:underline"
                            >
                                Sign in
                            </button>
                        </div>
                    </form>
                </div>
            </div>

            {/* Right Side - Illustration */}
            <div className="hidden lg:flex lg:flex-1 flex-col gap-8 bg-blue-100 shadow-2xl items-center justify-center p-12">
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
                    <p className="text-sm text-gray-500">Organize, manage, and access your educational files with ease</p>
                </div>
            </div>
        </div>
    );
};

export default Register;
