
import mongoose from "mongoose";

const sourceSchema = new mongoose.Schema(
    {
        chunkId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "DocumentChunk",
            required: true
        },

        pageNumber: {
            type: Number,
            required: true,
            min: 1
        },

        documentTitle: {
            type: String,
            required: true
        },

        excerpt: {
            type: String,
            maxlength: 300,
            default: ""
        }
    },
    {
        _id: false
    }
);

const messageSchema = new mongoose.Schema(
    {
        conversation: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Conversation",
            required: true,
            index: true
        },

        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },

        sequence: {
            type: Number,
            required: true,
            min: 1
        },

        role: {
            type: String,
            enum: ["user", "assistant"],
            required: true
        },

        content: {
            type: String,
            required: true,
            maxlength: 12000
        },

        sources: {
            type: [sourceSchema],
            default: []
        },

        status: {
            type: String,
            enum: ["completed", "failed"],
            default: "completed"
        }
    },
    {
        timestamps: true
    }
);

messageSchema.index(
    {
        conversation: 1,
        sequence: 1
    },
    {
        unique: true
    }
);

messageSchema.index({
    user: 1,
    conversation: 1,
    createdAt: 1
});

const Message = mongoose.model("Message", messageSchema);

export default Message;
