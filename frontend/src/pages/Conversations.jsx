
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    MessageSquare,
    Trash2,
    LoaderCircle,
    Bot,
    FileText,
    MessagesSquare
} from "lucide-react";
import { toast } from "react-hot-toast";

import {
    getConversations,
    deleteConversation
} from "../services/conversationService";

function Conversations() {
    const navigate = useNavigate();

    const [conversations, setConversations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [deletingId, setDeletingId] = useState(null);

    const fetchConversations = useCallback(async () => {
        try {
            setLoading(true);

            const response = await getConversations();

            if (!response.success) {
                throw new Error(
                    response.message || "Unable to load conversations."
                );
            }

            setConversations(response.conversations || []);
        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                error.message ||
                "Unable to load conversations."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchConversations();
    }, [fetchConversations]);

    const handleDelete = async (conversationId) => {
        const confirmed = window.confirm(
            "Are you sure you want to delete this conversation?"
        );

        if (!confirmed) return;

        try {
            setDeletingId(conversationId);

            const response = await deleteConversation(conversationId);

            if (!response.success) {
                throw new Error(
                    response.message || "Unable to delete conversation."
                );
            }

            setConversations((current) =>
                current.filter(
                    (conversation) => conversation._id !== conversationId
                )
            );

            toast.success("Conversation deleted.");
        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                error.message ||
                "Unable to delete conversation."
            );
        } finally {
            setDeletingId(null);
        }
    };

    if (loading) {
        return (
            <div className="flex min-h-[60vh] items-center justify-center">
                <LoaderCircle
                    size={35}
                    className="animate-spin text-indigo-600"
                />
            </div>
        );
    }

    return (
        <div className="mx-auto max-w-6xl space-y-8">
            <section>
                <p className="text-sm font-semibold text-indigo-600">
                    CHAT HISTORY
                </p>

                <h1 className="mt-2 text-3xl font-bold text-slate-900">
                    Conversations
                </h1>

                <p className="mt-2 text-slate-500">
                    Revisit your previous conversations with your documents.
                </p>
            </section>

            <section className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                    <div className="flex items-center gap-3">
                        <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
                            <MessagesSquare size={22} />
                        </div>

                        <div>
                            <p className="text-sm text-slate-500">
                                Total conversations
                            </p>

                            <p className="text-2xl font-bold text-slate-900">
                                {conversations.length}
                            </p>
                        </div>
                    </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                    <div className="flex items-center gap-3">
                        <div className="rounded-xl bg-violet-50 p-3 text-violet-600">
                            <MessageSquare size={22} />
                        </div>

                        <div>
                            <p className="text-sm text-slate-500">
                                Total messages
                            </p>

                            <p className="text-2xl font-bold text-slate-900">
                                {conversations.reduce(
                                    (total, conversation) =>
                                        total + (conversation.messageCount || 0),
                                    0
                                )}
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            <section>
                <div className="mb-4 flex items-center justify-between">
                    <h2 className="text-xl font-bold text-slate-900">
                        Your chat history
                    </h2>

                    <button
                        type="button"
                        onClick={() => navigate("/dashboard/chat")}
                        className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
                    >
                        New chat
                    </button>
                </div>

                {conversations.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
                        <Bot
                            size={40}
                            className="mx-auto text-slate-300"
                        />

                        <h3 className="mt-4 font-semibold text-slate-800">
                            No conversations yet
                        </h3>

                        <p className="mt-2 text-sm text-slate-500">
                            Start an AI conversation with one of your processed PDFs.
                        </p>

                        <button
                            type="button"
                            onClick={() => navigate("/dashboard/chat")}
                            className="mt-5 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
                        >
                            Open AI Chat
                        </button>
                    </div>
                ) : (
                    <div className="grid gap-4 md:grid-cols-2">
                        {conversations.map((conversation) => (
                            <article
                                key={conversation._id}
                                className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-indigo-200 hover:shadow-md"
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div className="flex min-w-0 items-center gap-3">
                                        <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
                                            <MessageSquare size={21} />
                                        </div>

                                        <div className="min-w-0">
                                            <h3 className="truncate font-semibold text-slate-900">
                                                {conversation.title || "New conversation"}
                                            </h3>

                                            <p className="mt-1 text-xs text-slate-500">
                                                {conversation.messageCount || 0} messages
                                            </p>
                                        </div>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() => handleDelete(conversation._id)}
                                        disabled={deletingId === conversation._id}
                                        className="rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                                        aria-label="Delete conversation"
                                    >
                                        {deletingId === conversation._id ? (
                                            <LoaderCircle
                                                size={18}
                                                className="animate-spin"
                                            />
                                        ) : (
                                            <Trash2 size={18} />
                                        )}
                                    </button>
                                </div>

                                <div className="mt-5 flex items-center gap-2 text-sm text-slate-500">
                                    <FileText size={16} />

                                    <span className="truncate">
                                        {typeof conversation.document === "object"
                                            ? conversation.document?.title || "Document"
                                            : "Associated document"}
                                    </span>
                                </div>

                                <div className="mt-5 border-t border-slate-100 pt-4">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            navigate("/dashboard/chat", {
                                                state: {
                                                    conversationId: conversation._id
                                                }
                                            })
                                        }
                                        className="w-full rounded-xl border border-indigo-200 px-4 py-3 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50"
                                    >
                                        Open conversation
                                    </button>
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </section>
        </div>
    );
}

export default Conversations;
