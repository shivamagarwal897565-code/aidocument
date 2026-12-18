
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FileText, User, Mail, Lock, ArrowRight } from "lucide-react";
import { toast } from "react-hot-toast";
import { useAuth } from "../context/AuthContext";

function Register() {
    const navigate = useNavigate();
    const { register } = useAuth();

    const [formData, setFormData] = useState({
        name: "",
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

        if (formData.name.trim().length < 2) {
            toast.error("Name must contain at least 2 characters.");
            return;
        }

        if (formData.password.length < 8) {
            toast.error("Password must contain at least 8 characters.");
            return;
        }

        try {
            setSubmitting(true);

            await register({
                name: formData.name.trim(),
                email: formData.email.trim(),
                password: formData.password
            });

            toast.success("Account created successfully.");
            navigate("/dashboard", { replace: true });
        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                error.message ||
                "Unable to create your account."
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
                    <h1 className="text-5xl font-bold leading-tight">
                        Start working
                        <span className="block text-indigo-400">
                            smarter with AI.
                        </span>
                    </h1>

                    <p className="mt-6 text-lg leading-8 text-slate-400">
                        Create your account and turn your documents into
                        an intelligent knowledge workspace.
                    </p>

                    <div className="mt-10 space-y-5">
                        <div className="flex items-center gap-4">
                            <div className="rounded-xl bg-slate-900 p-3 text-indigo-400">
                                <FileText size={22} />
                            </div>
                            <div>
                                <h3 className="font-semibold">Upload your PDFs</h3>
                                <p className="text-sm text-slate-400">
                                    Keep your documents organized.
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-4">
                            <div className="rounded-xl bg-slate-900 p-3 text-indigo-400">
                                <ArrowRight size={22} />
                            </div>
                            <div>
                                <h3 className="font-semibold">Ask questions with AI</h3>
                                <p className="text-sm text-slate-400">
                                    Find answers with document references.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                <p className="text-sm text-slate-500">
                    Your personal AI document workspace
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
                            Create your account
                        </h2>
                        <p className="mt-2 text-slate-500">
                            Get started with your AI document workspace.
                        </p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div>
                            <label htmlFor="name" className="block text-sm font-medium text-slate-700 mb-2">
                                Full name
                            </label>
                            <div className="relative">
                                <User size={19} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                                <input
                                    id="name"
                                    name="name"
                                    type="text"
                                    value={formData.name}
                                    onChange={handleChange}
                                    placeholder="Enter your name"
                                    autoComplete="name"
                                    minLength={2}
                                    maxLength={50}
                                    required
                                    className="w-full rounded-xl border border-slate-200 py-3.5 pl-12 pr-4 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
                                />
                            </div>
                        </div>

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
                                    className="w-full rounded-xl border border-slate-200 py-3.5 pl-12 pr-4 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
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
                                    placeholder="Create a password"
                                    autoComplete="new-password"
                                    minLength={8}
                                    required
                                    className="w-full rounded-xl border border-slate-200 py-3.5 pl-12 pr-4 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
                                />
                            </div>
                            <p className="mt-2 text-xs text-slate-400">
                                Use at least 8 characters.
                            </p>
                        </div>

                        <button
                            type="submit"
                            disabled={submitting}
                            className="w-full flex items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3.5 font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {submitting ? "Creating account..." : "Create account"}
                            {!submitting && <ArrowRight size={18} />}
                        </button>
                    </form>

                    <p className="mt-8 text-center text-sm text-slate-500">
                        Already have an account?{" "}
                        <Link
                            to="/login"
                            className="font-semibold text-indigo-600 hover:text-indigo-700"
                        >
                            Sign in
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
}

export default Register;
