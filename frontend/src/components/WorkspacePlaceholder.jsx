
import { Sparkles } from "lucide-react";

function WorkspacePlaceholder({ title, description }) {
    return (
        <div className="flex min-h-[60vh] items-center justify-center">
            <div className="max-w-md text-center">
                <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                    <Sparkles size={30} />
                </div>

                <h1 className="text-2xl font-bold text-slate-900">
                    {title}
                </h1>

                <p className="mt-3 leading-7 text-slate-500">
                    {description}
                </p>
            </div>
        </div>
    );
}

export default WorkspacePlaceholder;
