
import {
    FileText,
    Download,
    Trash2,
    RotateCw,
    FileCheck,
    Clock,
    AlertCircle,
    LoaderCircle
} from "lucide-react";

const statusConfig = {
    uploaded: {
        label: "Uploaded",
        icon: Clock,
        style: "bg-slate-100 text-slate-600"
    },
    processing: {
        label: "Processing",
        icon: LoaderCircle,
        style: "bg-blue-50 text-blue-700"
    },
    completed: {
        label: "Ready",
        icon: FileCheck,
        style: "bg-emerald-50 text-emerald-700"
    },
    failed: {
        label: "Failed",
        icon: AlertCircle,
        style: "bg-red-50 text-red-700"
    }
};

function formatFileSize(bytes) {
    if (!bytes) return "0 KB";

    if (bytes < 1024 * 1024) {
        return `${(bytes / 1024).toFixed(1)} KB`;
    }

    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function DocumentCard({
    document,
    onDownload,
    onDelete,
    onRetry,
    downloading,
    deleting,
    retrying
}) {
    const status = statusConfig[document.status] || statusConfig.uploaded;
    const StatusIcon = status.icon;

    return (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-indigo-200 hover:shadow-md">
            <div className="flex items-start justify-between gap-4">
                <div className="flex min-w-0 items-center gap-3">
                    <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
                        <FileText size={24} />
                    </div>

                    <div className="min-w-0">
                        <h3 className="truncate font-semibold text-slate-900">
                            {document.title}
                        </h3>
                        <p className="mt-1 truncate text-sm text-slate-500">
                            {document.originalName}
                        </p>
                    </div>
                </div>

                <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${status.style}`}>
                    <StatusIcon
                        size={14}
                        className={document.status === "processing" ? "animate-spin" : ""}
                    />
                    {status.label}
                </span>
            </div>

            <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-500">
                <span>{formatFileSize(document.size)}</span>

                {typeof document.pageCount === "number" && document.pageCount > 0 && (
                    <span>{document.pageCount} pages</span>
                )}

                {typeof document.chunkCount === "number" && document.chunkCount > 0 && (
                    <span>{document.chunkCount} chunks</span>
                )}

                <span>
                    {document.createdAt
                        ? new Date(document.createdAt).toLocaleDateString()
                        : ""}
                </span>
            </div>

            {document.status === "processing" && (
                <p className="mt-4 rounded-lg bg-blue-50 px-3 py-2 text-xs text-blue-700">
                    Your PDF is being processed. This may take a little time.
                </p>
            )}

            {document.status === "failed" && document.processingError && (
                <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
                    {document.processingError}
                </p>
            )}

            <div className="mt-5 flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                    type="button"
                    onClick={() => onDownload(document._id)}
                    disabled={downloading || deleting}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                >
                    <Download size={16} />
                    {downloading ? "Preparing..." : "Download"}
                </button>

                {(document.status === "failed" || document.status === "completed") && (
                    <button
                        type="button"
                        onClick={() => onRetry(document._id)}
                        disabled={retrying || deleting}
                        className="inline-flex items-center gap-2 rounded-lg bg-indigo-50 px-3 py-2 text-sm font-medium text-indigo-600 transition hover:bg-indigo-100 disabled:opacity-50"
                    >
                        <RotateCw size={16} />
                        {retrying ? "Retrying..." : "Reprocess"}
                    </button>
                )}

                <button
                    type="button"
                    onClick={() => onDelete(document._id)}
                    disabled={deleting || downloading || retrying || document.status === "processing"}
                    className="rounded-lg border border-red-100 p-2 text-red-500 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                    title={document.status === "processing" ? "Cannot delete while processing" : "Delete document"}
                    aria-label="Delete document"
                >
                    <Trash2 size={17} />
                </button>
            </div>
        </div>
    );
}

export default DocumentCard;
