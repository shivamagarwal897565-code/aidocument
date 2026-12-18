
import api from "./api";

export const getDocuments = async () => {
    const response = await api.get("/documents");
    return response.data;
};

export const uploadDocument = async (file, title) => {
    const formData = new FormData();

    formData.append("file", file);

    if (title.trim()) {
        formData.append("title", title.trim());
    }

    const response = await api.post("/documents/upload", formData);

    return response.data;
};

export const getDocumentById = async (id) => {
    const response = await api.get(`/documents/${id}`);
    return response.data;
};

export const downloadDocument = async (id) => {
    const response = await api.get(`/documents/${id}/download`);
    return response.data;
};

export const deleteDocument = async (id) => {
    const response = await api.delete(`/documents/${id}`);
    return response.data;
};

export const retryDocumentProcessing = async (id) => {
    const response = await api.post(`/documents/${id}/reprocess`);
    return response.data;
};
