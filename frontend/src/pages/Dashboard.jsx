
import { Link } from "react-router-dom";
import {
    FileText,
    Upload,
    MessageSquare,
    Search,
    ArrowRight,
    Sparkles
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

function Dashboard() {
    const { user } = useAuth();

    const quickActions = [
        {
            title: "Upload a document",
            description: "Add a PDF to your personal knowledge base.",
            icon: Upload,
            path: "/dashboard/documents",
            color: "bg-indigo-50 text-indigo-600"
        },
        {
            title: "Ask AI",
            description: "Get answers from your uploaded documents.",
            icon: MessageSquare,
            path: "/dashboard/chat",
            color: "bg-violet-50 text-violet-600"
        },
        {
            title: "Search documents",
            description: "Find relevant information using AI search.",
            icon: Search,
            path: "/dashboard/search",
            color: "bg-emerald-50 text-emerald-600"
        }
    ];

    return (
        <div className="mx-auto max-w-7xl space-y-8">
            <section>
                <p className="text-sm font-medium text-indigo-600">
                    YOUR WORKSPACE
                </p>

                <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                    Welcome back, {user?.name || "User"}
                </h1>

                <p className="mt-2 text-slate-500">
                    Your documents and AI assistant are ready when you are.
                </p>
            </section>

            <section className="relative overflow-hidden rounded-3xl bg-slate-950 p-7 text-white sm:p-10">
                <div className="relative z-10 max-w-2xl">
                    <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900 px-4 py-2 text-sm text-indigo-300">
                        <Sparkles size={16} />
                        AI-powered document intelligence
                    </div>

                    <h2 className="text-3xl font-bold leading-tight sm:text-4xl">
                        Understand your documents with AI.
                    </h2>

                    <p className="mt-4 max-w-xl leading-7 text-slate-400">
                        Upload your PDFs, ask questions in natural language,
                        and explore answers supported by relevant document pages.
                    </p>

                    <Link
                        to="/dashboard/documents"
                        className="mt-7 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white transition hover:bg-indigo-700"
                    >
                        <Upload size={18} />
                        Upload your first PDF
                        <ArrowRight size={17} />
                    </Link>
                </div>

                <div className="pointer-events-none absolute -right-16 -top-20 h-80 w-80 rounded-full bg-indigo-600/20 blur-3xl" />
                <div className="pointer-events-none absolute -bottom-32 right-40 h-64 w-64 rounded-full bg-violet-600/20 blur-3xl" />
            </section>

            <section>
                <div className="mb-5">
                    <h2 className="text-xl font-bold text-slate-900">
                        Quick actions
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Choose what you want to do next.
                    </p>
                </div>

                <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                    {quickActions.map((action) => {
                        const Icon = action.icon;

                        return (
                            <Link
                                key={action.title}
                                to={action.path}
                                className="group rounded-2xl border border-slate-200 bg-white p-6 transition hover:-translate-y-1 hover:border-indigo-200 hover:shadow-lg hover:shadow-slate-200/50"
                            >
                                <div className={`mb-5 inline-flex rounded-xl p-3 ${action.color}`}>
                                    <Icon size={23} />
                                </div>

                                <h3 className="font-semibold text-slate-900">
                                    {action.title}
                                </h3>

                                <p className="mt-2 text-sm leading-6 text-slate-500">
                                    {action.description}
                                </p>

                                <div className="mt-5 flex items-center gap-2 text-sm font-semibold text-indigo-600">
                                    Open
                                    <ArrowRight
                                        size={16}
                                        className="transition group-hover:translate-x-1"
                                    />
                                </div>
                            </Link>
                        );
                    })}
                </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-6">
                <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
                        <FileText size={22} />
                    </div>

                    <div>
                        <h2 className="font-semibold text-slate-900">
                            Your document library
                        </h2>
                        <p className="mt-1 text-sm text-slate-500">
                            Your uploaded PDFs will appear here.
                        </p>
                    </div>
                </div>

                <Link
                    to="/dashboard/documents"
                    className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
                >
                    View documents
                    <ArrowRight size={16} />
                </Link>
            </section>
        </div>
    );
}

export default Dashboard;
