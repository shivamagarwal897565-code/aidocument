
import mongoose from "mongoose";

const documentChunkSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        document: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Document",
            required: true
        },

        chunkIndex: {
            type: Number,
            required: true,
            min: 0
        },

        pageNumber: {
            type: Number,
            required: true,
            min: 1
        },

        content: {
            type: String,
            required: true
        },

        charCount: {
            type: Number,
            required: true,
            min: 1
        },

        embedding: {
            type: [Number],
            default: undefined,
            validate: {
                validator: function (value) {
                    return (
                        value === undefined ||
                        (
                            value.length === 384 &&
                            value.every(Number.isFinite)
                        )
                    );
                },
                message: "Embedding must contain 384 finite numbers"
            }
        },

        embeddingModel: {
            type: String,
            default: null
        }
    },
    {
        timestamps: true
    }
);

documentChunkSchema.index(
    {
        document: 1,
        chunkIndex: 1
    },
    {
        unique: true
    }
);

documentChunkSchema.index({
    user: 1,
    document: 1
});

const DocumentChunk = mongoose.model(
    "DocumentChunk",
    documentChunkSchema
);

export default DocumentChunk;
