
import { useState } from "react";
import { Outlet } from "react-router-dom";
import { Menu } from "lucide-react";
import Sidebar from "../components/Sidebar";

function DashboardLayout() {
    const [sidebarOpen, setSidebarOpen] = useState(false);

    const closeSidebar = () => {
        setSidebarOpen(false);
    };

    return (
        <div className="flex min-h-screen w-full bg-slate-50">
            <Sidebar
                isOpen={sidebarOpen}
                onClose={closeSidebar}
            />

            <div className="flex min-h-screen min-w-0 flex-1 flex-col">
                <header className="sticky top-0 z-30 flex h-20 shrink-0 items-center border-b border-slate-200 bg-white px-5 sm:px-8">
                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={() => setSidebarOpen(true)}
                            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
                            aria-label="Open sidebar"
                        >
                            <Menu size={22} />
                        </button>

                        <div>
                            <p className="text-sm font-semibold text-slate-900">
                                AI Document Workspace
                            </p>
                            <p className="text-xs text-slate-500">
                                Manage and explore your documents
                            </p>
                        </div>
                    </div>
                </header>

                <main className="min-w-0 flex-1 p-5 sm:p-8">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}

export default DashboardLayout;
