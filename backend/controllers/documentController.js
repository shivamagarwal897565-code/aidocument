import crypto from "crypto";
import path from "path";
import Document from "../models/Document.js";
import DocumentChunk from "../models/DocumentChunk.js";
import {
    uploadPDFToCloudinary,
    deletePDFFromCloudinary,
    generatePDFDownloadUrl
} from "../services/cloudinaryService.js";

const sanitizeFilename = (filename) => {
    if (typeof filename !== "string") {
        return "document.pdf";
    }

    const baseName = path.win32.basename(
        path.basename(filename)
    );

    const sanitized = baseName
        .replace(/[\u0000-\u001F\u007F]/g, "")
        .replace(/[<>:"/\\|?*]/g, "_")
        .trim()
        .slice(0, 255);

    return sanitized || "document.pdf";
};

const isValidObjectId = (id) => {
    return /^[a-f\d]{24}$/i.test(String(id));
};

export const uploadDocument = async (req, res, next) => {
    let uploadedAsset;

    try {
        if (!req.file?.buffer || req.file.buffer.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Please upload a PDF file"
            });
        }

        const isPDF =
            req.file.buffer.subarray(0, 5).toString() === "%PDF-";

        if (!isPDF) {
            return res.status(400).json({
                success: false,
                message: "Invalid PDF file"
            });
        }

        const originalName = sanitizeFilename(
            req.file.originalname
        );

        const suppliedTitle =
            typeof req.body.title === "string"
                ? req.body.title.trim()
                : "";

        const title = (
            suppliedTitle || originalName
        ).replace(/[\u0000-\u001F\u007F]/g, "").trim();

        if (!title) {
            return res.status(400).json({
                success: false,
                message: "Document title cannot be empty"
            });
        }

        if (title.length > 150) {
            return res.status(400).json({
                success: false,
                message: "Title cannot exceed 150 characters"
            });
        }

        const publicId =
            `ai-document-qa/${req.user.id}/${crypto.randomUUID()}.pdf`;

        uploadedAsset = await uploadPDFToCloudinary(
            req.file.buffer,
            publicId
        );

        const document = await Document.create({
            user: req.user.id,
            title,
            originalName,
            cloudinaryPublicId: uploadedAsset.public_id,
            cloudinaryAssetId: uploadedAsset.asset_id,
            resourceType: uploadedAsset.resource_type,
            deliveryType: uploadedAsset.type,
            mimeType: "application/pdf",
            size: uploadedAsset.bytes,
            status: "uploaded"
        });

        return res.status(201).json({
            success: true,
            message: "Document uploaded successfully",
            document: {
                id: document._id,
                title: document.title,
                originalName: document.originalName,
                size: document.size,
                status: document.status,
                createdAt: document.createdAt
            }
        });

    } catch (error) {
        if (uploadedAsset?.public_id) {
            try {
                await deletePDFFromCloudinary(
                    uploadedAsset.public_id
                );
            } catch (cleanupError) {
                console.error(
                    "Cloudinary cleanup failed:",
                    cleanupError.message
                );
            }
        }

        next(error);
    }
};

export const getDocuments = async (req, res, next) => {
    try {
        const documents = await Document.find({
            user: req.user.id,
            deleting: { $ne: true }
        })
            .select(
                "title originalName mimeType size status pageCount chunkCount processingError createdAt updatedAt"
            )
            .sort({
                createdAt: -1
            });

        return res.status(200).json({
            success: true,
            count: documents.length,
            documents
        });

    } catch (error) {
        next(error);
    }
};

export const getDocumentById = async (req, res, next) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid document ID"
            });
        }

        const document = await Document.findOne({
            _id: req.params.id,
            user: req.user.id,
            deleting: { $ne: true }
        }).select(
            "title originalName mimeType size status pageCount chunkCount processingError processedAt createdAt updatedAt"
        );

        if (!document) {
            return res.status(404).json({
                success: false,
                message: "Document not found"
            });
        }

        return res.status(200).json({
            success: true,
            document
        });

    } catch (error) {
        next(error);
    }
};

export const downloadDocument = async (req, res, next) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid document ID"
            });
        }

        const document = await Document.findOne({
            _id: req.params.id,
            user: req.user.id,
            deleting: { $ne: true }
        });

        if (!document) {
            return res.status(404).json({
                success: false,
                message: "Document not found"
            });
        }

        const downloadUrl = generatePDFDownloadUrl(
            document.cloudinaryPublicId,
            document.originalName
        );

        return res.status(200).json({
            success: true,
            downloadUrl,
            expiresIn: 300
        });

    } catch (error) {
        next(error);
    }
};

export const deleteDocument = async (req, res, next) => {
    let document;
    let cloudinaryDeleted = false;

    try {
        const { id } = req.params;

        if (!isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid document ID"
            });
        }

        document = await Document.findOneAndUpdate(
            {
                _id: id,
                user: req.user.id,
                deleting: { $ne: true },
                status: { $ne: "processing" }
            },
            {
                $set: {
                    deleting: true
                }
            },
            {
                returnDocument: "after"
            }
        );

        if (!document) {
            const existingDocument = await Document.findOne({
                _id: id,
                user: req.user.id
            }).select("status deleting");

            if (!existingDocument) {
                return res.status(404).json({
                    success: false,
                    message: "Document not found"
                });
            }

            return res.status(409).json({
                success: false,
                message: existingDocument.status === "processing"
                    ? "Document is currently being processed"
                    : "Document is already being deleted"
            });
        }

        const deletion = await deletePDFFromCloudinary(
            document.cloudinaryPublicId
        );

        if (
            deletion.result !== "ok" &&
            deletion.result !== "not found"
        ) {
            throw new Error(
                "Unable to delete PDF from storage"
            );
        }

        cloudinaryDeleted = true;

        await DocumentChunk.deleteMany({
            document: document._id,
            user: req.user.id
        });

        await Document.deleteOne({
            _id: document._id,
            user: req.user.id,
            deleting: true
        });

        return res.status(200).json({
            success: true,
            message: "Document deleted successfully"
        });

    } catch (error) {
        if (document?._id && !cloudinaryDeleted) {
            try {
                const stillExists = await Document.exists({
                    _id: document._id,
                    user: req.user.id
                });

                if (stillExists) {
                    await Document.updateOne(
                        {
                            _id: document._id,
                            user: req.user.id,
                            deleting: true
                        },
                        {
                            $set: {
                                deleting: false
                            }
                        }
                    );
                }
            } catch (rollbackError) {
                console.error(
                    "Document deletion recovery failed:",
                    rollbackError
                );
            }
        }

        if (error.message === "Unable to delete PDF from storage") {
            return res.status(502).json({
                success: false,
                message: error.message
            });
        }

        next(error);
    }
};

export const retryDocumentProcessing = async (
    req,
    res,
    next
) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid document ID"
            });
        }

        const document = await Document.findOneAndUpdate(
            {
                _id: req.params.id,
                user: req.user.id,
                deleting: { $ne: true },
                status: {
                    $in: ["failed", "completed"]
                }
            },
            {
                $set: {
                    status: "uploaded",
                    processingAttempts: 0,
                    processingStartedAt: null,
                    processingError: null,
                    pageCount: 0,
                    chunkCount: 0,
                    processedAt: null
                }
            },
            {
                returnDocument: "after"
            }
        );

        if (!document) {
            return res.status(404).json({
                success: false,
                message: "Failed or completed document not found"
            });
        }

        return res.status(202).json({
            success: true,
            message: "Document queued for processing again",
            documentId: document._id,
            status: document.status
        });

    } catch (error) {
        next(error);
    }
};
