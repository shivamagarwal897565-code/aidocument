
import { FileText, ExternalLink } from "lucide-react";

function SearchResult({ result }) {
    const score = typeof result.score === "number"
        ? result.score
        : typeof result.similarity === "number"
            ? result.similarity
            : null;

    return (
        <article className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-indigo-200 hover:shadow-md">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                    <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
                        <FileText size={19} />
                    </div>

                    <h3 className="truncate font-semibold text-slate-900">
                        {result.documentTitle || "Untitled document"}
                    </h3>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {result.pageNumber && (
                        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                            Page {result.pageNumber}
                        </span>
                    )}

                    {score !== null && (
                        <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">
                            Score: {score.toFixed(3)}
                        </span>
                    )}
                </div>
            </div>

            <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-slate-600">
                {result.content || "No matching text available."}
            </p>
        </article>
    );
}

export default SearchResult;
