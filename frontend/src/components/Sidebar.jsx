
import { NavLink } from "react-router-dom";
import {
    LayoutDashboard,
    FileText,
    MessageSquare,
    Search,
    History,
    LogOut,
    X
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

const navigation = [
    {
        name: "Overview",
        path: "/dashboard",
        icon: LayoutDashboard,
        end: true
    },
    {
        name: "My Documents",
        path: "/dashboard/documents",
        icon: FileText
    },
    {
        name: "AI Chat",
        path: "/dashboard/chat",
        icon: MessageSquare
    },
    {
        name: "Search",
        path: "/dashboard/search",
        icon: Search
    },
    {
        name: "Conversations",
        path: "/dashboard/conversations",
        icon: History
    }
];

function Sidebar({ isOpen, onClose }) {
    const { user, logout } = useAuth();

    return (
        <>
            {isOpen && (
                <div
                    className="fixed inset-0 z-40 bg-slate-950/60 lg:hidden"
                    onClick={onClose}
                />
            )}

            <aside
                className={`fixed inset-y-0 left-0 z-50 flex h-screen w-64 shrink-0 flex-col border-r border-slate-200 bg-white transition-transform duration-300 dark:border-gray-800 dark:bg-gray-900 lg:sticky lg:top-0 lg:z-40 lg:translate-x-0 ${
                    isOpen ? "translate-x-0" : "-translate-x-full"
                }`}
            >
                <div className="flex h-20 shrink-0 items-center justify-between border-b border-gray-200 px-5 dark:border-gray-800">
                    <NavLink
                        to="/dashboard"
                        className="flex items-center gap-2"
                        onClick={onClose}
                    >
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
                            <FileText size={20} />
                        </div>

                        <span className="text-xl font-bold text-gray-900 dark:text-white">
                            DocuMind AI
                        </span>
                    </NavLink>

                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 lg:hidden"
                        aria-label="Close sidebar"
                    >
                        <X size={20} />
                    </button>
                </div>

                <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5">
                    <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
                        Workspace
                    </p>

                    {navigation.map((item) => {
                        const Icon = item.icon;

                        return (
                            <NavLink
                                key={item.name}
                                to={item.path}
                                end={item.end}
                                onClick={onClose}
                                className={({ isActive }) =>
                                    `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                                        isActive
                                            ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-400"
                                            : "text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
                                    }`
                                }
                            >
                                <Icon size={19} />
                                {item.name}
                            </NavLink>
                        );
                    })}
                </nav>

                <div className="shrink-0 border-t border-gray-200 p-4 dark:border-gray-800">
                    <div className="mb-4 flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 font-semibold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-400">
                            {user?.name?.charAt(0)?.toUpperCase() || "U"}
                        </div>

                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-gray-900 dark:text-white">
                                {user?.name || "User"}
                            </p>
                            <p className="truncate text-xs text-gray-500 dark:text-gray-400">
                                {user?.email || ""}
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={logout}
                        className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10"
                    >
                        <LogOut size={19} />
                        Logout
                    </button>
                </div>
            </aside>
        </>
    );
}

export default Sidebar;
