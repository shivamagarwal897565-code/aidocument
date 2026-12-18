
import { useEffect, useState } from "react";
import {
    Search as SearchIcon,
    FileText,
    LoaderCircle,
    X
} from "lucide-react";
import { toast } from "react-hot-toast";

import { getDocuments } from "../services/documentService";
import { semanticSearch } from "../services/searchService";
import SearchResult from "../components/SearchResult";

function Search() {
    const [documents, setDocuments] = useState([]);
    const [query, setQuery] = useState("");
    const [documentId, setDocumentId] = useState("");
    const [limit, setLimit] = useState("8");
    const [results, setResults] = useState([]);
    const [searchedQuery, setSearchedQuery] = useState("");
    const [loading, setLoading] = useState(false);
    const [documentsLoading, setDocumentsLoading] = useState(true);
    const [hasSearched, setHasSearched] = useState(false);

    useEffect(() => {
        const fetchDocuments = async () => {
            try {
                const response = await getDocuments();

                if (!response.success) {
                    throw new Error(
                        response.message || "Unable to load documents."
                    );
                }

                setDocuments(
                    (response.documents || []).filter(
                        (document) => document.status === "completed"
                    )
                );
            } catch (error) {
                toast.error(
                    error.response?.data?.message ||
                    error.message ||
                    "Unable to load documents."
                );
            } finally {
                setDocumentsLoading(false);
            }
        };

        fetchDocuments();
    }, []);

    const handleSearch = async (event) => {
        event.preventDefault();

        const trimmedQuery = query.trim();

        if (trimmedQuery.length < 2) {
            toast.error("Enter at least 2 characters.");
            return;
        }

        if (trimmedQuery.length > 1000) {
            toast.error("Search query cannot exceed 1000 characters.");
            return;
        }

        try {
            setLoading(true);
            setHasSearched(true);
            setResults([]);
            setSearchedQuery(trimmedQuery);

            const response = await semanticSearch({
                query: trimmedQuery,
                documentId,
                limit: Number(limit)
            });

            if (!response.success) {
                throw new Error(
                    response.message || "Search failed."
                );
            }

            setResults(response.results || []);
        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                error.message ||
                "Unable to search documents."
            );
        } finally {
            setLoading(false);
        }
    };

    const handleClear = () => {
        setQuery("");
        setResults([]);
        setSearchedQuery("");
        setHasSearched(false);
    };

    return (
        <div className="mx-auto max-w-5xl space-y-8">
            <section>
                <p className="text-sm font-medium text-indigo-600">
                    INTELLIGENT SEARCH
                </p>

                <h1 className="mt-2 text-3xl font-bold text-slate-900">
                    Search your documents
                </h1>

                <p className="mt-2 text-slate-500">
                    Find relevant information using natural language.
                </p>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
                <form onSubmit={handleSearch} className="space-y-5">
                    <div>
                        <label
                            htmlFor="semantic-query"
                            className="mb-2 block text-sm font-semibold text-slate-700"
                        >
                            What are you looking for?
                        </label>

                        <div className="flex items-start gap-3 rounded-xl border border-slate-200 px-4 py-3 focus-within:border-indigo-500 focus-within:ring-4 focus-within:ring-indigo-50">
                            <SearchIcon
                                size={21}
                                className="mt-1 shrink-0 text-slate-400"
                            />

                            <textarea
                                id="semantic-query"
                                value={query}
                                onChange={(event) => setQuery(event.target.value)}
                                maxLength={1000}
                                rows={3}
                                placeholder="Example: Explain the main principles of machine learning..."
                                className="w-full resize-y bg-transparent text-sm leading-6 outline-none"
                            />
                        </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                            <label
                                htmlFor="search-document"
                                className="mb-2 block text-sm font-semibold text-slate-700"
                            >
                                Search in
                            </label>

                            <select
                                id="search-document"
                                value={documentId}
                                onChange={(event) => setDocumentId(event.target.value)}
                                disabled={documentsLoading}
                                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-indigo-500"
                            >
                                <option value="">All my documents</option>

                                {documents.map((document) => (
                                    <option
                                        key={document._id}
                                        value={document._id}
                                    >
                                        {document.title}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label
                                htmlFor="search-limit"
                                className="mb-2 block text-sm font-semibold text-slate-700"
                            >
                                Maximum results
                            </label>

                            <select
                                id="search-limit"
                                value={limit}
                                onChange={(event) => setLimit(event.target.value)}
                                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-indigo-500"
                            >
                                {[5, 8, 10, 15, 20].map((value) => (
                                    <option key={value} value={value}>
                                        {value} results
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="flex flex-wrap gap-3">
                        <button
                            type="submit"
                            disabled={loading}
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
                        >
                            {loading ? (
                                <LoaderCircle size={18} className="animate-spin" />
                            ) : (
                                <SearchIcon size={18} />
                            )}

                            {loading ? "Searching..." : "Search documents"}
                        </button>

                        <button
                            type="button"
                            onClick={handleClear}
                            disabled={loading}
                            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                        >
                            <X size={17} />
                            Clear
                        </button>
                    </div>
                </form>
            </section>

            {hasSearched && (
                <section className="space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h2 className="text-xl font-bold text-slate-900">
                                Search results
                            </h2>

                            <p className="mt-1 text-sm text-slate-500">
                                Results for "{searchedQuery}"
                            </p>
                        </div>

                        {!loading && (
                            <span className="rounded-full bg-indigo-50 px-3 py-1.5 text-sm font-semibold text-indigo-700">
                                {results.length} results
                            </span>
                        )}
                    </div>

                    {loading ? (
                        <div className="flex min-h-48 items-center justify-center">
                            <LoaderCircle
                                size={34}
                                className="animate-spin text-indigo-600"
                            />
                        </div>
                    ) : results.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
                            <FileText
                                size={38}
                                className="mx-auto text-slate-300"
                            />

                            <h3 className="mt-4 font-semibold text-slate-800">
                                No matching results
                            </h3>

                            <p className="mt-2 text-sm text-slate-500">
                                Try another query or search across all documents.
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {results.map((result, index) => (
                                <SearchResult
                                    key={result._id || result.chunkId || index}
                                    result={result}
                                />
                            ))}
                        </div>
                    )}
                </section>
            )}
        </div>
    );
}

export default Search;
