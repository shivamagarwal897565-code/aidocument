
import express from "express";
import rateLimit from "express-rate-limit";

import protect from "../middleware/authMiddleware.js";

import {
    createConversation,
    getConversations,
    getConversationMessages,
    sendConversationMessage,
    deleteConversation
} from "../controllers/conversationController.js";

const router = express.Router();

const messageLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many messages. Please try again later."
    }
});

router.use(protect);

router.post("/", createConversation);

router.get("/", getConversations);

router.get("/:id/messages", getConversationMessages);

router.post(
    "/:id/messages",
    messageLimiter,
    sendConversationMessage
);

router.delete("/:id", deleteConversation);

export default router;
