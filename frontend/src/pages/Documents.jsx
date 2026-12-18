
import { useCallback, useEffect, useState } from "react";
import {
    FileText,
    Upload,
    RefreshCw,
    FolderOpen
} from "lucide-react";
import { toast } from "react-hot-toast";

import DocumentCard from "../components/DocumentCard";

import {
    getDocuments,
    uploadDocument,
    downloadDocument,
    deleteDocument,
    retryDocumentProcessing
} from "../services/documentService";

const MAX_FILE_SIZE = 10 * 1024 * 1024;

function Documents() {
    const [documents, setDocuments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState(false);
    const [selectedFile, setSelectedFile] = useState(null);
    const [title, setTitle] = useState("");
    const [downloadingId, setDownloadingId] = useState(null);
    const [deletingId, setDeletingId] = useState(null);
    const [retryingId, setRetryingId] = useState(null);

    const fetchDocuments = useCallback(async (showError = true) => {
        try {
            const response = await getDocuments();

            if (!response.success) {
                throw new Error(response.message || "Unable to fetch documents.");
            }

            setDocuments(response.documents || []);
        } catch (error) {
            if (showError) {
                toast.error(
                    error.response?.data?.message ||
                    error.message ||
                    "Unable to load documents."
                );
            }
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchDocuments();
    }, [fetchDocuments]);

    useEffect(() => {
        const hasPendingDocuments = documents.some(
            (document) =>
                document.status === "uploaded" ||
                document.status === "processing"
        );

        if (!hasPendingDocuments) {
            return;
        }

        const intervalId = setInterval(() => {
            fetchDocuments(false);
        }, 5000);

        return () => clearInterval(intervalId);
    }, [documents, fetchDocuments]);

    const handleFileChange = (event) => {
        const file = event.target.files?.[0];

        if (!file) {
            setSelectedFile(null);
            return;
        }

        if (!file.name.toLowerCase().endsWith(".pdf")) {
            toast.error("Only PDF files are allowed.");
            event.target.value = "";
            setSelectedFile(null);
            return;
        }

        if (file.size > MAX_FILE_SIZE) {
            toast.error("PDF size cannot exceed 10 MB.");
            event.target.value = "";
            setSelectedFile(null);
            return;
        }

        setSelectedFile(file);

        if (!title.trim()) {
            setTitle(file.name.replace(/\.pdf$/i, ""));
        }
    };

    const handleUpload = async (event) => {
        event.preventDefault();

        if (!selectedFile) {
            toast.error("Please select a PDF file.");
            return;
        }

        if (title.trim().length > 150) {
            toast.error("Document title cannot exceed 150 characters.");
            return;
        }

        try {
            setUploading(true);

            const response = await uploadDocument(
                selectedFile,
                title
            );

            if (!response.success) {
                throw new Error(response.message || "Upload failed.");
            }

            toast.success(response.message || "Document uploaded successfully.");

            setSelectedFile(null);
            setTitle("");

            const fileInput = document.getElementById("document-file");
            if (fileInput) fileInput.value = "";

            await fetchDocuments();
        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                error.message ||
                "Unable to upload document."
            );
        } finally {
            setUploading(false);
        }
    };

    const handleDownload = async (id) => {
        try {
            setDownloadingId(id);

            const response = await downloadDocument(id);

            if (!response.success || !response.downloadUrl) {
                throw new Error("Unable to generate document download link.");
            }

            const link = document.createElement("a");
            link.href = response.downloadUrl;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            document.body.appendChild(link);
            link.click();
            link.remove();

            toast.success("Download link generated.");
        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                error.message ||
                "Unable to download document."
            );
        } finally {
            setDownloadingId(null);
        }
    };

    const handleDelete = async (id) => {
        const confirmed = window.confirm(
            "Are you sure you want to permanently delete this PDF?"
        );

        if (!confirmed) return;

        try {
            setDeletingId(id);

            const response = await deleteDocument(id);

            if (!response.success) {
                throw new Error(response.message || "Unable to delete document.");
            }

            setDocuments((current) =>
                current.filter((document) => document._id !== id)
            );

            toast.success(response.message || "Document deleted successfully.");
        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                error.message ||
                "Unable to delete document."
            );

            await fetchDocuments(false);
        } finally {
            setDeletingId(null);
        }
    };

    const handleRetry = async (id) => {
        try {
            setRetryingId(id);

            const response = await retryDocumentProcessing(id);

            if (!response.success) {
                throw new Error(response.message || "Unable to retry processing.");
            }

            toast.success(response.message || "Document queued for processing.");

            await fetchDocuments(false);
        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                error.message ||
                "Unable to retry document processing."
            );
        } finally {
            setRetryingId(null);
        }
    };

    const completedCount = documents.filter(
        (document) => document.status === "completed"
    ).length;

    const processingCount = documents.filter(
        (document) =>
            document.status === "uploaded" ||
            document.status === "processing"
    ).length;

    const failedCount = documents.filter(
        (document) => document.status === "failed"
    ).length;

    return (
        <div className="mx-auto max-w-7xl space-y-8">
            <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <p className="text-sm font-medium text-indigo-600">
                        YOUR LIBRARY
                    </p>

                    <h1 className="mt-2 text-3xl font-bold text-slate-900">
                        My Documents
                    </h1>

                    <p className="mt-2 text-slate-500">
                        Upload and manage your PDF documents.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => fetchDocuments()}
                    disabled={loading}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                >
                    <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
                    Refresh
                </button>
            </section>

            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                    <p className="text-sm text-slate-500">Total documents</p>
                    <p className="mt-2 text-3xl font-bold text-slate-900">
                        {documents.length}
                    </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                    <p className="text-sm text-slate-500">Ready</p>
                    <p className="mt-2 text-3xl font-bold text-emerald-600">
                        {completedCount}
                    </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                    <p className="text-sm text-slate-500">Processing</p>
                    <p className="mt-2 text-3xl font-bold text-blue-600">
                        {processingCount}
                    </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                    <p className="text-sm text-slate-500">Failed</p>
                    <p className="mt-2 text-3xl font-bold text-red-600">
                        {failedCount}
                    </p>
                </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-6">
                <div className="mb-6 flex items-center gap-3">
                    <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
                        <Upload size={22} />
                    </div>

                    <div>
                        <h2 className="text-lg font-bold text-slate-900">
                            Upload a PDF
                        </h2>
                        <p className="mt-1 text-sm text-slate-500">
                            Add a document to your AI knowledge workspace.
                        </p>
                    </div>
                </div>

                <form onSubmit={handleUpload} className="space-y-5">
                    <div>
                        <label
                            htmlFor="document-title"
                            className="mb-2 block text-sm font-medium text-slate-700"
                        >
                            Document title
                        </label>

                        <input
                            id="document-title"
                            type="text"
                            value={title}
                            onChange={(event) => setTitle(event.target.value)}
                            maxLength={150}
                            placeholder="Enter document title"
                            className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="document-file"
                            className="mb-2 block text-sm font-medium text-slate-700"
                        >
                            Select PDF file
                        </label>

                        <input
                            id="document-file"
                            type="file"
                            accept=".pdf,application/pdf"
                            onChange={handleFileChange}
                            className="block w-full rounded-xl border border-slate-200 bg-white text-sm text-slate-600 file:mr-4 file:border-0 file:bg-indigo-50 file:px-4 file:py-3 file:font-semibold file:text-indigo-700 hover:file:bg-indigo-100"
                        />

                        <p className="mt-2 text-xs text-slate-400">
                            PDF files only. Maximum file size: 10 MB.
                        </p>
                    </div>

                    {selectedFile && (
                        <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-4">
                            <FileText className="shrink-0 text-indigo-600" size={22} />

                            <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-semibold text-slate-800">
                                    {selectedFile.name}
                                </p>
                                <p className="text-xs text-slate-500">
                                    {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                                </p>
                            </div>
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={uploading || !selectedFile}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3.5 font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                    >
                        <Upload size={18} />
                        {uploading ? "Uploading..." : "Upload document"}
                    </button>
                </form>
            </section>

            <section>
                <div className="mb-5 flex items-center justify-between">
                    <div>
                        <h2 className="text-xl font-bold text-slate-900">
                            Uploaded documents
                        </h2>
                        <p className="mt-1 text-sm text-slate-500">
                            Your PDFs and their processing status.
                        </p>
                    </div>

                    <span className="rounded-full bg-slate-100 px-3 py-1.5 text-sm font-semibold text-slate-600">
                        {documents.length} files
                    </span>
                </div>

                {loading ? (
                    <div className="flex min-h-48 items-center justify-center">
                        <div className="h-9 w-9 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
                    </div>
                ) : documents.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
                        <FolderOpen className="mx-auto text-slate-300" size={42} />

                        <h3 className="mt-4 text-lg font-semibold text-slate-800">
                            No documents yet
                        </h3>

                        <p className="mt-2 text-sm text-slate-500">
                            Upload your first PDF to start using your AI document assistant.
                        </p>
                    </div>
                ) : (
                    <div className="grid gap-5 xl:grid-cols-2">
                        {documents.map((document) => (
                            <DocumentCard
                                key={document._id}
                                document={document}
                                onDownload={handleDownload}
                                onDelete={handleDelete}
                                onRetry={handleRetry}
                                downloading={downloadingId === document._id}
                                deleting={deletingId === document._id}
                                retrying={retryingId === document._id}
                            />
                        ))}
                    </div>
                )}
            </section>
        </div>
    );
}

export default Documents;
