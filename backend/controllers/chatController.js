import mongoose from "mongoose";
import Document from "../models/Document.js";
import {
    generateEmbeddings
} from "../services/embeddingService.js";

import {
    searchDocumentChunks
} from "../services/vectorSearchService.js";

import {
    generateRAGAnswer
} from "../services/ragService.js";

export const askDocument = async (req, res, next) => {
    try {
        const { question } = req.body;
        const documentId = req.params.id;

        if (
            typeof question !== "string" ||
            question.trim().length < 2 ||
            question.trim().length > 1000
        ) {
            return res.status(400).json({
                success: false,
                message: "Question must contain between 2 and 1000 characters"
            });
        }

        if (!mongoose.Types.ObjectId.isValid(documentId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid document ID"
            });
        }

        const userId = new mongoose.Types.ObjectId(
            req.user.id
        );

        const document = await Document.findOne({
    _id: documentId,
    user: userId,
    deleting: { $ne: true }
}).select(
    "title originalName status pageCount chunkCount"
);

        if (!document) {
            return res.status(404).json({
                success: false,
                message: "Document not found"
            });
        }
        if (document.status !== "completed") {
            return res.status(409).json({
                success: false,
                message: "Document is not ready for questions",
                status: document.status
            });
        }
        if (document.chunkCount < 1) {
            return res.status(409).json({
                success: false,
                message: "Document has no searchable text chunks"
            });
        }
        const [questionEmbedding] = await generateEmbeddings([
            question.trim()
        ]);
        const retrievedChunks = await searchDocumentChunks({
            queryEmbedding: questionEmbedding,
            userId,
            documentId: document._id,
            limit: 6
        });
        const result = await generateRAGAnswer(
            question.trim(),
            retrievedChunks
        );
        return res.status(200).json({
            success: true,
            document: {
                id: document._id,
                title: document.title
            },
            question: question.trim(),
            answer: result.answer,
            sources: result.sources,
            retrievedChunkCount: retrievedChunks.length
        });
    } catch (error) {
        next(error);
    }
};