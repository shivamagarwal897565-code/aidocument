
import mongoose from "mongoose";

const documentSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },
        title: {
            type: String,
            required: true,
            trim: true,
            maxlength: 150
        },
        originalName: {
            type: String,
            required: true,
            maxlength: 255
        },
        cloudinaryPublicId: {
            type: String,
            required: true,
            unique: true
        },
        cloudinaryAssetId: {
            type: String,
            required: true,
            unique: true
        },
        resourceType: {
            type: String,
            default: "raw",
            required: true
        },
        deliveryType: {
            type: String,
            default: "authenticated",
            required: true
        },
        mimeType: {
            type: String,
            required: true,
            default: "application/pdf"
        },
        size: {
            type: Number,
            required: true,
            min: 1
        },
        status: {
            type: String,
            enum: ["uploaded", "processing", "completed", "failed"],
            default: "uploaded",
            index: true
        },
        deleting: {
            type: Boolean,
            default: false,
            index: true
        },
        pageCount: {
            type: Number,
            default: 0,
            min: 0
        },
        chunkCount: {
            type: Number,
            default: 0,
            min: 0
        },
        processingAttempts: {
            type: Number,
            default: 0,
            min: 0
        },
        processingStartedAt: {
            type: Date,
            default: null
        },
workerLeaseId: {
    type: String,
    default: null,
    index: true
},
        processingError: {
            type: String,
            default: null
        },
        processedAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

documentSchema.index({
    user: 1,
    createdAt: -1
});

documentSchema.index({
    status: 1,
    createdAt: 1
});

documentSchema.index({
    deleting: 1,
    status: 1
});

const Document = mongoose.model("Document", documentSchema);

export default Document;
