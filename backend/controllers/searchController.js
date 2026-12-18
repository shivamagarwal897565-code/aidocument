import mongoose from "mongoose";
import {
    generateEmbeddings
} from "../services/embeddingService.js";
import {
    searchDocumentChunks
} from "../services/vectorSearchService.js";

export const semanticSearch = async (req, res, next) => {
    try {
        const { query, documentId } = req.body;

        const limit = req.body.limit === undefined
            ? 8
            : Number(req.body.limit);

        if (
            typeof query !== "string" ||
            query.trim().length < 2 ||
            query.trim().length > 1000
        ) {
            return res.status(400).json({
                success: false,
                message: "Query must contain between 2 and 1000 characters"
            });
        }

        if (
            !Number.isInteger(limit) ||
            limit < 1 ||
            limit > 20
        ) {
            return res.status(400).json({
                success: false,
                message: "Limit must be between 1 and 20"
            });
        }

        if (
            documentId !== undefined &&
            (
                typeof documentId !== "string" ||
                !mongoose.Types.ObjectId.isValid(documentId)
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid document ID"
            });
        }

        const userId = new mongoose.Types.ObjectId(
            req.user.id
        );

        const selectedDocumentId = documentId
            ? new mongoose.Types.ObjectId(documentId)
            : undefined;

        const [queryEmbedding] = await generateEmbeddings([
            query.trim()
        ]);

        const results = await searchDocumentChunks({
            queryEmbedding,
            userId,
            documentId: selectedDocumentId,
            limit
        });

        return res.status(200).json({
            success: true,
            query: query.trim(),
            count: results.length,
            results
        });

    } catch (error) {
        next(error);
    }
};
