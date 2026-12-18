
import { Bot, User, FileText } from "lucide-react";

function ChatMessage({ message }) {
    const isAssistant = message.role === "assistant";

    return (
        <div className={`flex gap-3 ${isAssistant ? "justify-start" : "justify-end"}`}>
            {isAssistant && (
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-700">
                    <Bot size={19} />
                </div>
            )}

            <div className={`max-w-[85%] min-w-0 sm:max-w-[75%]`}>
                <div
                    className={`rounded-2xl px-4 py-3 ${
                        isAssistant
                            ? "rounded-tl-sm border border-slate-200 bg-white text-slate-800"
                            : "rounded-tr-sm bg-indigo-600 text-white"
                    }`}
                >
                    <p className="whitespace-pre-wrap break-words text-sm leading-7">
                        {message.content}
                    </p>
                </div>

                {isAssistant && message.status === "failed" && (
                    <p className="mt-2 text-xs text-red-600">
                        This response could not be completed.
                    </p>
                )}

                {isAssistant && message.sources?.length > 0 && (
                    <div className="mt-3 space-y-2">
                        <p className="text-xs font-semibold text-slate-500">
                            Sources
                        </p>

                        {message.sources.map((source, index) => (
                            <div
                                key={`${source.chunkId || index}-${index}`}
                                className="rounded-xl border border-slate-200 bg-white p-3"
                            >
                                <div className="flex items-center gap-2 text-xs font-semibold text-indigo-700">
                                    <FileText size={14} />
                                    {source.documentTitle || "Document"}
                                    {source.pageNumber
                                        ? ` · Page ${source.pageNumber}`
                                        : ""}
                                </div>

                                {source.excerpt && (
                                    <p className="mt-2 whitespace-pre-wrap text-xs leading-6 text-slate-600">
                                        {source.excerpt}
                                    </p>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {!isAssistant && (
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-200 text-slate-700">
                    <User size={18} />
                </div>
            )}
        </div>
    );
}

export default ChatMessage;
