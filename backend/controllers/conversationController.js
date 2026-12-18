import crypto from "crypto";
import mongoose from "mongoose";
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
import Document from "../models/Document.js";
import {
    runChatGraph
} from "../services/chatGraphService.js";

const isValidId = (id) => {
    return mongoose.Types.ObjectId.isValid(id);
};

export const createConversation = async (req, res, next) => {
    try {
        const { documentId } = req.body;

        if (
            typeof documentId !== "string" ||
            !isValidId(documentId)
        ) {
            return res.status(400).json({
                success: false,
                message: "A valid document ID is required"
            });
        }

        const document = await Document.findOne({
            _id: documentId,
            user: req.user.id,
            status: "completed",
            deleting: { $ne: true }
        }).select("title status");

        if (!document) {
            return res.status(404).json({
                success: false,
                message: "Completed document not found"
            });
        }

        const conversation = await Conversation.create({
            user: req.user.id,
            document: document._id,
            title: "New conversation"
        });

        return res.status(201).json({
            success: true,
            message: "Conversation created",
            conversation: {
                id: conversation._id,
                title: conversation.title,
                documentId: conversation.document,
                documentTitle: document.title,
                messageCount: conversation.messageCount,
                createdAt: conversation.createdAt
            }
        });

    } catch (error) {
        next(error);
    }
};

export const getConversations = async (req, res, next) => {
    try {
        const conversations = await Conversation.find({
            user: req.user.id
        })
            .populate({
                path: "document",
                select: "title originalName"
            })
            .select(
                "title document messageCount lastMessageAt createdAt"
            )
            .sort({
                lastMessageAt: -1
            })
            .limit(100)
            .lean();

        return res.status(200).json({
            success: true,
            count: conversations.length,
            conversations
        });

    } catch (error) {
        next(error);
    }
};

export const getConversationMessages = async (
    req,
    res,
    next
) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid conversation ID"
            });
        }

        const conversation = await Conversation.findOne({
            _id: id,
            user: req.user.id
        }).select("_id title document");

        if (!conversation) {
            return res.status(404).json({
                success: false,
                message: "Conversation not found"
            });
        }

        const limit = req.query.limit === undefined
            ? 30
            : Number(req.query.limit);

        if (
            !Number.isInteger(limit) ||
            limit < 1 ||
            limit > 100
        ) {
            return res.status(400).json({
                success: false,
                message: "Limit must be between 1 and 100"
            });
        }

        const before = req.query.before === undefined
            ? null
            : Number(req.query.before);

        if (
            before !== null &&
            (!Number.isInteger(before) || before < 1)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid message cursor"
            });
        }

        const filter = {
            conversation: conversation._id,
            user: req.user.id
        };

        if (before !== null) {
            filter.sequence = {
                $lt: before
            };
        }

        const messages = await Message.find(filter)
            .sort({
                sequence: -1
            })
            .limit(limit)
            .lean();

        messages.reverse();

        return res.status(200).json({
            success: true,
            conversation,
            count: messages.length,
            messages,
            nextCursor: messages.length === limit
                ? messages[0].sequence
                : null
        });

    } catch (error) {
        next(error);
    }
};

export const sendConversationMessage = async (
    req,
    res,
    next
) => {
    const { id } = req.params;

    let requestId;
    let userMessage;
    let assistantMessage;
    let lockAcquired = false;
    let userCountCommitted = false;
    let assistantCountCommitted = false;

    try {
        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid conversation ID"
            });
        }

        const { content } = req.body;

        if (
            typeof content !== "string" ||
            content.trim().length < 2 ||
            content.trim().length > 1000
        ) {
            return res.status(400).json({
                success: false,
                message: "Message must contain between 2 and 1000 characters"
            });
        }

        const cleanedContent = content.trim();

        const conversation = await Conversation.findOne({
            _id: id,
            user: req.user.id
        });

        if (!conversation) {
            return res.status(404).json({
                success: false,
                message: "Conversation not found"
            });
        }

        requestId = crypto.randomUUID();

        const lockedConversation =
            await Conversation.findOneAndUpdate(
                {
                    _id: conversation._id,
                    user: req.user.id,
                    activeRequestId: null
                },
                {
                    $set: {
                        activeRequestId: requestId
                    }
                },
                {
                    returnDocument: "after"
                }
            );

        if (!lockedConversation) {
            return res.status(409).json({
                success: false,
                message: "Another message is being processed. Please wait."
            });
        }

        lockAcquired = true;

        const document = await Document.findOne({
            _id: lockedConversation.document,
            user: req.user.id,
            status: "completed",
            deleting: { $ne: true }
        }).select("title status");

        if (!document) {
            return res.status(409).json({
                success: false,
                message: "The associated document is no longer available for chat"
            });
        }

        const history = await Message.find({
            conversation: lockedConversation._id,
            user: req.user.id,
            status: "completed"
        })
            .sort({
                sequence: -1
            })
            .limit(10)
            .select("role content")
            .lean();

        history.reverse();

        const userSequence =
            lockedConversation.messageCount + 1;

        userMessage = await Message.create({
            conversation: lockedConversation._id,
            user: req.user.id,
            sequence: userSequence,
            role: "user",
            content: cleanedContent,
            status: "completed"
        });

        const updatedConversation =
            await Conversation.findOneAndUpdate(
                {
                    _id: lockedConversation._id,
                    user: req.user.id,
                    activeRequestId: requestId
                },
                {
                    $inc: {
                        messageCount: 1
                    },
                    $set: {
                        lastMessageAt: new Date(),
                        ...(userSequence === 1
                            ? {
                                title: cleanedContent.slice(0, 60)
                            }
                            : {})
                    }
                },
                {
                    returnDocument: "after"
                }
            );

        if (!updatedConversation) {
            throw new Error("Unable to update conversation");
        }

        userCountCommitted = true;

        const result = await runChatGraph({
            question: cleanedContent,
            history,
            userId: new mongoose.Types.ObjectId(
                req.user.id
            ),
            documentId: lockedConversation.document
        });

        if (
            !result ||
            typeof result.answer !== "string" ||
            !result.answer.trim()
        ) {
            throw new Error("AI service returned an invalid response");
        }

        const assistantSequence =
            updatedConversation.messageCount + 1;

        assistantMessage = await Message.create({
            conversation: lockedConversation._id,
            user: req.user.id,
            sequence: assistantSequence,
            role: "assistant",
            content: result.answer,
            sources: Array.isArray(result.sources)
                ? result.sources
                : [],
            status: "completed"
        });

        const finalConversation =
            await Conversation.findOneAndUpdate(
                {
                    _id: lockedConversation._id,
                    user: req.user.id,
                    activeRequestId: requestId
                },
                {
                    $inc: {
                        messageCount: 1
                    },
                    $set: {
                        lastMessageAt: new Date()
                    }
                },
                {
                    returnDocument: "after"
                }
            );

        if (!finalConversation) {
            throw new Error("Unable to finalize conversation");
        }

        assistantCountCommitted = true;

        return res.status(200).json({
            success: true,
            conversationId: finalConversation._id,
            userMessage,
            assistantMessage,
            standaloneQuestion: result.standaloneQuestion,
            retrievedChunkCount: Array.isArray(result.retrievedChunks)
                ? result.retrievedChunks.length
                : 0
        });

    } catch (error) {
        if (userMessage) {
            await Message.updateOne(
                {
                    _id: userMessage._id,
                    user: req.user.id,
                    status: "completed"
                },
                {
                    $set: {
                        status: "failed"
                    }
                }
            ).catch((updateError) => {
                console.error(
                    "Failed to update user message status:",
                    updateError.message
                );
            });

            if (!userCountCommitted && lockAcquired) {
                await Conversation.updateOne(
                    {
                        _id: id,
                        user: req.user.id,
                        activeRequestId: requestId
                    },
                    {
                        $inc: {
                            messageCount: 1
                        }
                    }
                ).catch((updateError) => {
                    console.error(
                        "Failed to reconcile user message count:",
                        updateError.message
                    );
                });
            }
        }

        if (assistantMessage && !assistantCountCommitted) {
            await Conversation.updateOne(
                {
                    _id: id,
                    user: req.user.id,
                    activeRequestId: requestId
                },
                {
                    $inc: {
                        messageCount: 1
                    }
                }
            ).catch((updateError) => {
                console.error(
                    "Failed to reconcile assistant message count:",
                    updateError.message
                );
            });
        }
        next(error);

    } finally {
        if (lockAcquired) {
            await Conversation.updateOne(
                {
                    _id: id,
                    user: req.user.id,
                    activeRequestId: requestId
                },
                {
                    $set: {
                        activeRequestId: null
                    }
                }
            ).catch((error) => {
                console.error(
                    "Failed to release conversation lock:",
                    error.message
                );
            });
        }
    }
};

export const deleteConversation = async (
    req,
    res,
    next
) => {
    const session = await mongoose.startSession();

    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid conversation ID"
            });
        }
        let deleted = false;

        await session.withTransaction(async () => {
            const conversation =
                await Conversation.findOneAndDelete(
                    {
                        _id: id,
                        user: req.user.id,
                        activeRequestId: null
                    },
                    {
                        session
                    }
                );

            if (!conversation) {
                return;
            }

            await Message.deleteMany(
                {
                    conversation: conversation._id,
                    user: req.user.id
                },
                {
                    session
                }
            );

            deleted = true;
        });
        if (!deleted) {
            return res.status(409).json({
                success: false,
                message: "Conversation not found or currently processing"
            });
        }
        return res.status(200).json({
            success: true,
            message: "Conversation deleted successfully"
        });
    } catch (error) {
        next(error);
    } finally {
        await session.endSession();
    }
};
