
import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
    Bot,
    FileText,
    MessageSquare,
    Plus,
    Send,
    Trash2,
    LoaderCircle,
    ChevronUp
} from "lucide-react";
import { toast } from "react-hot-toast";

import { getDocuments } from "../services/documentService";

import {
    getConversations,
    createConversation,
    getConversationMessages,
    sendConversationMessage,
    deleteConversation
} from "../services/conversationService";

import ChatMessage from "../components/ChatMessage";

function Chat() {
    const location = useLocation();
    const navigate = useNavigate();

    const [documents, setDocuments] = useState([]);
    const [conversations, setConversations] = useState([]);
    const [selectedDocumentId, setSelectedDocumentId] = useState("");
    const [activeConversation, setActiveConversation] = useState(null);
    const [messages, setMessages] = useState([]);
    const [nextCursor, setNextCursor] = useState(null);
    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(true);
    const [messagesLoading, setMessagesLoading] = useState(false);
    const [olderMessagesLoading, setOlderMessagesLoading] = useState(false);
    const [sending, setSending] = useState(false);
    const [creating, setCreating] = useState(false);
    const [deletingId, setDeletingId] = useState(null);

    const messagesEndRef = useRef(null);
    const requestRef = useRef(0);

    const fetchInitialData = useCallback(async () => {
        try {
            const [documentResponse, conversationResponse] =
                await Promise.all([
                    getDocuments(),
                    getConversations()
                ]);

            if (!documentResponse.success) {
                throw new Error(
                    documentResponse.message || "Unable to load documents."
                );
            }

            if (!conversationResponse.success) {
                throw new Error(
                    conversationResponse.message || "Unable to load conversations."
                );
            }

            setDocuments(
                (documentResponse.documents || []).filter(
                    (document) => document.status === "completed"
                )
            );

            setConversations(conversationResponse.conversations || []);
        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                error.message ||
                "Unable to load chat workspace."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchInitialData();
    }, [fetchInitialData]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({
            behavior: "smooth"
        });
    }, [messages]);

    const loadMessages = useCallback(async (conversation) => {
        if (!conversation?._id) return;

        const requestId = ++requestRef.current;

        setActiveConversation(conversation);
        setMessages([]);
        setNextCursor(null);
        setMessagesLoading(true);

        try {
            const response = await getConversationMessages(conversation._id);

            if (requestId !== requestRef.current) return;

            if (!response.success) {
                throw new Error(
                    response.message || "Unable to load messages."
                );
            }

            setMessages(response.messages || []);
            setNextCursor(response.nextCursor || null);

            const returnedConversation = response.conversation || {};

            const documentId =
                conversation.document?._id ||
                conversation.document ||
                returnedConversation.document?._id ||
                returnedConversation.document ||
                "";

            setActiveConversation({
                ...conversation,
                ...returnedConversation,
                _id: conversation._id,
                document: conversation.document || returnedConversation.document
            });

            setSelectedDocumentId(
                typeof documentId === "object"
                    ? documentId._id || ""
                    : documentId
            );
        } catch (error) {
            if (requestId === requestRef.current) {
                setActiveConversation(null);
                setMessages([]);

                toast.error(
                    error.response?.data?.message ||
                    error.message ||
                    "Unable to load conversation."
                );
            }
        } finally {
            if (requestId === requestRef.current) {
                setMessagesLoading(false);
            }
        }
    }, []);

    useEffect(() => {
        if (loading) return;

        const conversationId = location.state?.conversationId;

        if (!conversationId) return;

        const conversation = conversations.find(
            (item) => item._id === conversationId
        );

        navigate("/dashboard/chat", {
            replace: true,
            state: {}
        });

        if (conversation) {
            loadMessages(conversation);
        } else {
            toast.error("Conversation not found.");
        }
    }, [
        loading,
        location.state,
        conversations,
        navigate,
        loadMessages
    ]);

    const handleNewConversation = async () => {
        if (!selectedDocumentId) {
            toast.error("Select a completed document first.");
            return;
        }

        try {
            setCreating(true);

            const response = await createConversation(selectedDocumentId);

            if (!response.success || !response.conversation?._id) {
                throw new Error(
                    response.message || "Unable to create conversation."
                );
            }

            const conversation = response.conversation;

            requestRef.current += 1;

            setConversations((current) => [
                conversation,
                ...current.filter(
                    (item) => item._id !== conversation._id
                )
            ]);

            setActiveConversation(conversation);
            setMessages([]);
            setNextCursor(null);

            toast.success("New conversation created.");
        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                error.message ||
                "Unable to create conversation."
            );
        } finally {
            setCreating(false);
        }
    };

    const handleLoadOlderMessages = async () => {
        if (!activeConversation?._id || !nextCursor || olderMessagesLoading) {
            return;
        }

        const requestId = requestRef.current;

        try {
            setOlderMessagesLoading(true);

            const response = await getConversationMessages(
                activeConversation._id,
                nextCursor
            );

            if (requestId !== requestRef.current) return;

            if (!response.success) {
                throw new Error(
                    response.message || "Unable to load older messages."
                );
            }

            setMessages((current) => [
                ...(response.messages || []),
                ...current
            ]);

            setNextCursor(response.nextCursor || null);
        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                error.message ||
                "Unable to load older messages."
            );
        } finally {
            if (requestId === requestRef.current) {
                setOlderMessagesLoading(false);
            }
        }
    };

    const handleSendMessage = async (event) => {
        event.preventDefault();

        const content = input.trim();

        if (!content || sending) return;

        if (!activeConversation) {
            toast.error("Start or select a conversation first.");
            return;
        }

        if (content.length > 12000) {
            toast.error("Message cannot exceed 12,000 characters.");
            return;
        }

        try {
            setSending(true);
            setInput("");

            const response = await sendConversationMessage(
                activeConversation._id,
                content
            );

            if (!response.success) {
                throw new Error(
                    response.message || "Unable to send message."
                );
            }

            const newMessages = [
                response.userMessage,
                response.assistantMessage
            ].filter(Boolean);

            setMessages((current) => [
                ...current,
                ...newMessages
            ]);

            setConversations((current) =>
                current.map((conversation) =>
                    conversation._id === activeConversation._id
                        ? {
                            ...conversation,
                            messageCount:
                                (conversation.messageCount || 0) + newMessages.length,
                            lastMessageAt: new Date().toISOString()
                        }
                        : conversation
                )
            );

            if (response.conversation) {
                setActiveConversation((current) => ({
                    ...current,
                    ...response.conversation,
                    document: current.document
                }));
            }
        } catch (error) {
            setInput(content);

            toast.error(
                error.response?.data?.message ||
                error.message ||
                "Unable to send message."
            );
        } finally {
            setSending(false);
        }
    };

    const handleDeleteConversation = async (conversationId) => {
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

            if (activeConversation?._id === conversationId) {
                requestRef.current += 1;
                setActiveConversation(null);
                setMessages([]);
                setNextCursor(null);
                setSelectedDocumentId("");
            }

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
                    className="animate-spin text-indigo-600"
                    size={35}
                />
            </div>
        );
    }

    return (
        <div className="mx-auto grid max-w-7xl gap-5 xl:grid-cols-[300px_minmax(0,1fr)]">
            <aside className="flex flex-col rounded-2xl border border-slate-200 bg-white">
                <div className="border-b border-slate-200 p-5">
                    <h1 className="text-xl font-bold text-slate-900">
                        AI Chat
                    </h1>

                    <p className="mt-1 text-sm text-slate-500">
                        Ask questions about your PDFs.
                    </p>
                </div>

                <div className="space-y-3 border-b border-slate-200 p-4">
                    <label
                        htmlFor="chat-document"
                        className="block text-sm font-semibold text-slate-700"
                    >
                        Select document
                    </label>

                    <select
                        id="chat-document"
                        value={selectedDocumentId}
                        onChange={(event) =>
                            setSelectedDocumentId(event.target.value)
                        }
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
                    >
                        <option value="">Choose a completed PDF</option>

                        {documents.map((document) => (
                            <option key={document._id} value={document._id}>
                                {document.title}
                            </option>
                        ))}
                    </select>

                    <button
                        type="button"
                        onClick={handleNewConversation}
                        disabled={!selectedDocumentId || creating}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {creating ? (
                            <LoaderCircle size={17} className="animate-spin" />
                        ) : (
                            <Plus size={17} />
                        )}
                        New conversation
                    </button>
                </div>

                <div className="p-4">
                    <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
                        <MessageSquare size={17} />
                        Previous conversations
                    </div>

                    {conversations.length === 0 ? (
                        <p className="rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500">
                            No conversations yet.
                        </p>
                    ) : (
                        <div className="max-h-[430px] space-y-2 overflow-y-auto">
                            {conversations.map((conversation) => (
                                <div
                                    key={conversation._id}
                                    className={`flex items-center gap-2 rounded-xl border p-3 transition ${
                                        activeConversation?._id === conversation._id
                                            ? "border-indigo-200 bg-indigo-50"
                                            : "border-transparent hover:bg-slate-50"
                                    }`}
                                >
                                    <button
                                        type="button"
                                        onClick={() => loadMessages(conversation)}
                                        className="min-w-0 flex-1 text-left"
                                    >
                                        <p className="truncate text-sm font-semibold text-slate-800">
                                            {conversation.title || "New conversation"}
                                        </p>

                                        <p className="mt-1 truncate text-xs text-slate-500">
                                            {conversation.document?.title ||
                                                conversation.document?.originalName ||
                                                "Document conversation"}
                                        </p>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            handleDeleteConversation(conversation._id)
                                        }
                                        disabled={deletingId === conversation._id}
                                        className="shrink-0 rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                                        aria-label="Delete conversation"
                                    >
                                        {deletingId === conversation._id ? (
                                            <LoaderCircle
                                                size={16}
                                                className="animate-spin"
                                            />
                                        ) : (
                                            <Trash2 size={16} />
                                        )}
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </aside>

            <section className="flex min-h-[650px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
                <div className="flex items-center gap-3 border-b border-slate-200 bg-white p-5">
                    <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
                        <Bot size={22} />
                    </div>

                    <div className="min-w-0">
                        <h2 className="font-bold text-slate-900">
                            Document AI Assistant
                        </h2>

                        <p className="truncate text-xs text-slate-500">
                            {activeConversation
                                ? activeConversation.document?.title ||
                                    activeConversation.document?.originalName ||
                                    "Selected document conversation"
                                : "Select a document and start a conversation"}
                        </p>
                    </div>
                </div>

                <div className="flex-1 space-y-6 overflow-y-auto p-5 sm:p-7">
                    {activeConversation && nextCursor && (
                        <div className="flex justify-center">
                            <button
                                type="button"
                                onClick={handleLoadOlderMessages}
                                disabled={olderMessagesLoading}
                                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                            >
                                {olderMessagesLoading ? (
                                    <LoaderCircle
                                        size={16}
                                        className="animate-spin"
                                    />
                                ) : (
                                    <ChevronUp size={16} />
                                )}
                                Load older messages
                            </button>
                        </div>
                    )}

                    {!activeConversation ? (
                        <div className="flex min-h-[450px] flex-col items-center justify-center text-center">
                            <div className="rounded-2xl bg-indigo-50 p-5 text-indigo-600">
                                <FileText size={34} />
                            </div>

                            <h3 className="mt-5 text-lg font-bold text-slate-900">
                                Start chatting with your documents
                            </h3>

                            <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
                                Select a completed PDF from the sidebar and create a new conversation.
                            </p>
                        </div>
                    ) : messagesLoading ? (
                        <div className="flex min-h-[450px] items-center justify-center">
                            <LoaderCircle
                                size={32}
                                className="animate-spin text-indigo-600"
                            />
                        </div>
                    ) : messages.length === 0 ? (
                        <div className="flex min-h-[450px] flex-col items-center justify-center text-center">
                            <Bot size={38} className="text-indigo-500" />

                            <h3 className="mt-4 font-bold text-slate-900">
                                Ask your first question
                            </h3>

                            <p className="mt-2 text-sm text-slate-500">
                                Your answers will be based on the selected PDF.
                            </p>
                        </div>
                    ) : (
                        messages.map((message) => (
                            <ChatMessage
                                key={message._id || `${message.sequence}-${message.role}`}
                                message={message}
                            />
                        ))
                    )}

                    {sending && (
                        <div className="flex items-center gap-3 text-sm text-slate-500">
                            <Bot size={20} className="text-indigo-600" />
                            <span>AI is preparing your answer...</span>
                            <LoaderCircle size={16} className="animate-spin" />
                        </div>
                    )}

                    <div ref={messagesEndRef} />
                </div>

                <form
                    onSubmit={handleSendMessage}
                    className="border-t border-slate-200 bg-white p-4 sm:p-5"
                >
                    <div className="flex items-end gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-2 focus-within:border-indigo-400 focus-within:ring-4 focus-within:ring-indigo-50">
                        <textarea
                            value={input}
                            onChange={(event) => setInput(event.target.value)}
                            onKeyDown={(event) => {
                                if (
                                    event.key === "Enter" &&
                                    !event.shiftKey &&
                                    !event.nativeEvent.isComposing
                                ) {
                                    event.preventDefault();
                                    event.currentTarget.form.requestSubmit();
                                }
                            }}
                            maxLength={12000}
                            rows={2}
                            placeholder={
                                activeConversation
                                    ? "Ask a question about this document..."
                                    : "Start a conversation first..."
                            }
                            disabled={!activeConversation || sending}
                            className="max-h-36 min-h-12 flex-1 resize-y bg-transparent px-3 py-2 text-sm outline-none placeholder:text-slate-400 disabled:cursor-not-allowed"
                        />

                        <button
                            type="submit"
                            disabled={!activeConversation || !input.trim() || sending}
                            className="rounded-xl bg-indigo-600 p-3 text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
                            aria-label="Send message"
                        >
                            <Send size={19} />
                        </button>
                    </div>

                    <p className="mt-2 text-center text-xs text-slate-400">
                        Answers are generated from your selected document.
                    </p>
                </form>
            </section>
        </div>
    );
}

export default Chat;
