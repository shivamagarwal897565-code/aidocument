
import express from "express";
import rateLimit from "express-rate-limit";

import protect from "../middleware/authMiddleware.js";
import upload from "../middleware/uploadMiddleware.js";

import { semanticSearch } from "../controllers/searchController.js";
import {
    askDocument
} from "../controllers/chatController.js";

import {
    uploadDocument,
    getDocuments,
    getDocumentById,
    downloadDocument,
    deleteDocument,
    retryDocumentProcessing
} from "../controllers/documentController.js";

const router = express.Router();

const uploadLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 20,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many uploads. Please try again later."
    }
});

const retryLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many processing retries. Please try again later."
    }
});

const searchLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many search requests. Please try again later."
    }
});

const askLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many questions. Please try again later."
    }
});

router.use(protect);

router.post(
    "/upload",
    uploadLimiter,
    upload.single("file"),
    uploadDocument
);

router.get("/", getDocuments);

router.post(
    "/:id/reprocess",
    retryLimiter,
    retryDocumentProcessing
);

router.post(
    "/search",
    searchLimiter,
    semanticSearch
);

router.post(
    "/:id/ask",
    askLimiter,
    askDocument
);

router.get("/:id/download", downloadDocument);

router.get("/:id", getDocumentById);

router.delete("/:id", deleteDocument);

export default router;
