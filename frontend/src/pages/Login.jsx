
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FileText, Mail, Lock, ArrowRight } from "lucide-react";
import { toast } from "react-hot-toast";
import { useAuth } from "../context/AuthContext";

function Login() {
    const navigate = useNavigate();
    const { login } = useAuth();

    const [formData, setFormData] = useState({
        email: "",
        password: ""
    });

    const [submitting, setSubmitting] = useState(false);

    const handleChange = (event) => {
        setFormData({
            ...formData,
            [event.target.name]: event.target.value
        });
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (!formData.email.trim() || !formData.password) {
            toast.error("Please enter your email and password.");
            return;
        }

        try {
            setSubmitting(true);
            await login({
                email: formData.email.trim(),
                password: formData.password
            });

            toast.success("Login successful.");
            navigate("/dashboard", { replace: true });
        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                error.message ||
                "Unable to log in."
            );
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="min-h-screen grid lg:grid-cols-2 bg-white">
            <div className="hidden lg:flex flex-col justify-between bg-slate-950 text-white p-12">
                <div className="flex items-center gap-3">
                    <div className="bg-indigo-600 p-2.5 rounded-xl">
                        <FileText size={25} />
                    </div>
                    <span className="text-xl font-semibold">DocuMind AI</span>
                </div>

                <div className="max-w-lg">
                    <div className="inline-flex items-center gap-2 rounded-full border border-slate-700 px-4 py-2 text-sm text-slate-300 mb-8">
                        <span className="h-2 w-2 rounded-full bg-green-400" />
                        Intelligent document assistance
                    </div>

                    <h1 className="text-5xl font-bold leading-tight">
                        Your documents.
                        <span className="block text-indigo-400">
                            Your AI assistant.
                        </span>
                    </h1>

                    <p className="mt-6 text-lg leading-8 text-slate-400">
                        Upload your PDFs, ask questions, and get accurate
                        answers backed by references from your documents.
                    </p>

                    <div className="mt-10 grid grid-cols-2 gap-4">
                        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                            <FileText className="text-indigo-400 mb-3" />
                            <h3 className="font-semibold">Smart documents</h3>
                            <p className="mt-2 text-sm text-slate-400">
                                Manage and understand your PDF files.
                            </p>
                        </div>

                        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                            <ArrowRight className="text-indigo-400 mb-3" />
                            <h3 className="font-semibold">AI-powered answers</h3>
                            <p className="mt-2 text-sm text-slate-400">
                                Ask questions and find relevant information.
                            </p>
                        </div>
                    </div>
                </div>

                <p className="text-sm text-slate-500">
                    AI-powered document intelligence
                </p>
            </div>

            <div className="flex items-center justify-center px-6 py-12">
                <div className="w-full max-w-md">
                    <div className="lg:hidden flex items-center justify-center gap-3 mb-12">
                        <div className="bg-indigo-600 text-white p-2.5 rounded-xl">
                            <FileText size={24} />
                        </div>
                        <span className="text-xl font-bold text-slate-900">
                            DocuMind AI
                        </span>
                    </div>

                    <div className="mb-8">
                        <h2 className="text-3xl font-bold text-slate-900">
                            Welcome back
                        </h2>
                        <p className="mt-2 text-slate-500">
                            Sign in to continue to your workspace.
                        </p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div>
                            <label htmlFor="email" className="block text-sm font-medium text-slate-700 mb-2">
                                Email address
                            </label>

                            <div className="relative">
                                <Mail size={19} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                                <input
                                    id="email"
                                    name="email"
                                    type="email"
                                    value={formData.email}
                                    onChange={handleChange}
                                    placeholder="you@example.com"
                                    autoComplete="email"
                                    required
                                    className="w-full rounded-xl border border-slate-200 bg-white py-3.5 pl-12 pr-4 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
                                />
                            </div>
                        </div>

                        <div>
                            <label htmlFor="password" className="block text-sm font-medium text-slate-700 mb-2">
                                Password
                            </label>

                            <div className="relative">
                                <Lock size={19} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                                <input
                                    id="password"
                                    name="password"
                                    type="password"
                                    value={formData.password}
                                    onChange={handleChange}
                                    placeholder="Enter your password"
                                    autoComplete="current-password"
                                    required
                                    className="w-full rounded-xl border border-slate-200 bg-white py-3.5 pl-12 pr-4 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
                                />
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={submitting}
                            className="w-full flex items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3.5 font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {submitting ? "Signing in..." : "Sign in"}
                            {!submitting && <ArrowRight size={18} />}
                        </button>
                    </form>

                    <div className="relative my-8">
                        <div className="absolute inset-0 flex items-center">
                            <div className="w-full border-t border-slate-200" />
                        </div>
                        <div className="relative flex justify-center">
                            <span className="bg-white px-4 text-sm text-slate-400">
                                New to DocuMind AI?
                            </span>
                        </div>
                    </div>

                    <Link
                        to="/register"
                        className="block w-full rounded-xl border border-slate-200 py-3.5 text-center font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                    >
                        Create an account
                    </Link>

                    <p className="mt-8 text-center text-xs text-slate-400">
                        By continuing, you agree to use this service responsibly.
                    </p>
                </div>
            </div>
        </div>
    );
}

export default Login;
