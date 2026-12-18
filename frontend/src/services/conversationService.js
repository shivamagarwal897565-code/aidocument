
import api from "./api";

const normalizeCreatedConversation = (conversation) => {
    if (!conversation) return null;

    return {
        ...conversation,
        _id: conversation.id,
        document: {
            _id: conversation.documentId,
            title: conversation.documentTitle,
            originalName: conversation.documentTitle
        }
    };
};

export const getConversations = async () => {
    const response = await api.get("/conversations");
    return response.data;
};

export const createConversation = async (documentId) => {
    const response = await api.post("/conversations", { documentId });

    return {
        ...response.data,
        conversation: normalizeCreatedConversation(response.data.conversation)
    };
};

export const getConversationMessages = async (conversationId, before) => {
    const params = {};

    if (before) {
        params.before = before;
    }

    const response = await api.get(
        `/conversations/${conversationId}/messages`,
        { params }
    );

    return response.data;
};

export const sendConversationMessage = async (conversationId, content) => {
    const response = await api.post(
        `/conversations/${conversationId}/messages`,
        { content }
    );

    return response.data;
};

export const deleteConversation = async (conversationId) => {
    const response = await api.delete(`/conversations/${conversationId}`);
    return response.data;
};
