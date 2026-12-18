
import mongoose from "mongoose";
import DocumentChunk from "../models/DocumentChunk.js";

const VECTOR_INDEX_NAME = "document_chunks_vector_index";
const EMBEDDING_DIMENSIONS = 384;

const validateObjectId = (value, fieldName) => {
    if (!mongoose.Types.ObjectId.isValid(value)) {
        throw new Error(`Invalid ${fieldName}`);
    }

    return new mongoose.Types.ObjectId(value);
};

export const searchDocumentChunks = async ({
    queryEmbedding,
    userId,
    documentId,
    limit = 8
}) => {
    if (
        !Array.isArray(queryEmbedding) ||
        queryEmbedding.length !== EMBEDDING_DIMENSIONS ||
        queryEmbedding.some(
            (value) => !Number.isFinite(value)
        )
    ) {
        throw new Error("Invalid query embedding");
    }

    if (
        !Number.isInteger(limit) ||
        limit < 1 ||
        limit > 20
    ) {
        throw new Error("Search limit must be between 1 and 20");
    }

    const selectedUserId = validateObjectId(
        userId,
        "user ID"
    );

    const selectedDocumentId = documentId
        ? validateObjectId(documentId, "document ID")
        : null;

    const filter = {
        user: selectedUserId
    };

    if (selectedDocumentId) {
        filter.document = selectedDocumentId;
    }

    const candidateLimit = Math.max(limit * 20, 100);

    const results = await DocumentChunk.aggregate([
        {
            $vectorSearch: {
                index: VECTOR_INDEX_NAME,
                path: "embedding",
                queryVector: queryEmbedding,
                numCandidates: candidateLimit,
                limit: candidateLimit,
                filter
            }
        },
        {
            $project: {
                _id: 1,
                document: 1,
                chunkIndex: 1,
                pageNumber: 1,
                content: 1,
                score: {
                    $meta: "vectorSearchScore"
                }
            }
        },
        {
            $lookup: {
                from: "documents",
                localField: "document",
                foreignField: "_id",
                pipeline: [
                    {
                        $project: {
                            title: 1,
                            originalName: 1,
                            status: 1,
                            deleting: 1
                        }
                    }
                ],
                as: "documentDetails"
            }
        },
        {
            $unwind: {
                path: "$documentDetails",
                preserveNullAndEmptyArrays: false
            }
        },
        {
            $match: {
                "documentDetails.status": "completed",
                "documentDetails.deleting": {
                    $ne: true
                }
            }
        },
        {
            $project: {
                _id: 1,
                documentId: "$document",
                documentTitle: "$documentDetails.title",
                originalName: "$documentDetails.originalName",
                chunkIndex: 1,
                pageNumber: 1,
                content: 1,
                score: 1
            }
        },
        {
            $limit: limit
        }
    ]);

    return results;
};
