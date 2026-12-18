
import api from "./api";

export const semanticSearch = async ({
    query,
    documentId,
    limit = 8
}) => {
    const payload = {
        query: query.trim(),
        limit
    };

    if (documentId) {
        payload.documentId = documentId;
    }

    const response = await api.post("/documents/search", payload);

    return response.data;
};
