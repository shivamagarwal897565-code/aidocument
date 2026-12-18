
import mongoose from "mongoose";

const conversationSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },
        document: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Document",
            required: true,
            index: true
        },
        title: {
            type: String,
            trim: true,
            maxlength: 120,
            default: "New conversation"
        },
        messageCount: {
            type: Number,
            default: 0,
            min: 0
        },
        activeRequestId: {
            type: String,
            default: null
        },
        lastMessageAt: {
            type: Date,
            default: Date.now
        }
    },
    {
        timestamps: true
    }
);

conversationSchema.index({
    user: 1,
    lastMessageAt: -1
});

conversationSchema.index({
    user: 1,
    document: 1,
    lastMessageAt: -1
});

const Conversation = mongoose.model(
    "Conversation",
    conversationSchema
);

export default Conversation;
