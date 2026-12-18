
import "dotenv/config";

import crypto from "crypto";
import { pathToFileURL } from "node:url";

import connectDB from "../config/db.js";
import Document from "../models/Document.js";
import DocumentChunk from "../models/DocumentChunk.js";

import {
    downloadPDFBuffer
} from "../services/cloudinaryService.js";

import {
    extractPDFPages
} from "../services/pdfProcessingService.js";

import {
    createDocumentChunks
} from "../services/chunkingService.js";

import {
    generateEmbeddings,
    getEmbeddingModel
} from "../services/embeddingService.js";

const POLL_INTERVAL = 3000;
const LEASE_DURATION = 30 * 60 * 1000;
const HEARTBEAT_INTERVAL = 2 * 60 * 1000;
const MAX_ATTEMPTS = 3;
const BATCH_SIZE = 500;

const sleep = (milliseconds) =>
    new Promise((resolve) => setTimeout(resolve, milliseconds));

const saveChunks = async (chunks) => {
    for (
        let index = 0;
        index < chunks.length;
        index += BATCH_SIZE
    ) {
        const batch = chunks.slice(
            index,
            index + BATCH_SIZE
        );

        await DocumentChunk.insertMany(batch, {
            ordered: true
        });
    }
};

const renewLease = async (documentId, workerLeaseId) => {
    const result = await Document.updateOne(
        {
            _id: documentId,
            status: "processing",
            workerLeaseId,
            deleting: {
                $ne: true
            }
        },
        {
            $set: {
                processingStartedAt: new Date()
            }
        }
    );

    return result.modifiedCount === 1;
};

const processDocument = async (document, workerLeaseId) => {
    let heartbeat;
    let leaseLost = false;

    const ensureLease = async () => {
        if (leaseLost) {
            throw new Error("Document processing lease was lost");
        }

        const renewed = await renewLease(
            document._id,
            workerLeaseId
        );

        if (!renewed) {
            leaseLost = true;
            throw new Error("Document processing lease was lost");
        }
    };

    try {
        console.log(`Processing document: ${document._id}`);

        heartbeat = setInterval(async () => {
            try {
                const renewed = await renewLease(
                    document._id,
                    workerLeaseId
                );

                if (!renewed) {
                    leaseLost = true;
                    console.error(
                        `Worker lease lost: ${document._id}`
                    );
                }
            } catch (error) {
                leaseLost = true;
                console.error(
                    `Worker heartbeat failed: ${document._id}`,
                    error
                );
            }
        }, HEARTBEAT_INTERVAL);

        const buffer = await downloadPDFBuffer(
            document.cloudinaryPublicId
        );

        await ensureLease();

        const extraction = await extractPDFPages(buffer);

        await ensureLease();

        const chunks = await createDocumentChunks(
            extraction.pages,
            document.user,
            document._id
        );

        if (!chunks.length) {
            throw new Error("No searchable text found in PDF");
        }

        await ensureLease();

        const embeddings = await generateEmbeddings(
            chunks.map((chunk) => chunk.content)
        );

        if (embeddings.length !== chunks.length) {
            throw new Error(
                "Embedding count does not match chunk count"
            );
        }

        await ensureLease();

        const embeddingModel = getEmbeddingModel();

        const embeddedChunks = chunks.map(
            (chunk, index) => ({
                ...chunk,
                embedding: embeddings[index],
                embeddingModel
            })
        );

        const ownership = await Document.findOne({
            _id: document._id,
            status: "processing",
            workerLeaseId,
            deleting: {
                $ne: true
            }
        }).select("_id");

        if (!ownership) {
            leaseLost = true;
            throw new Error("Document processing lease was lost");
        }

        await DocumentChunk.deleteMany({
            document: document._id
        });

        await saveChunks(embeddedChunks);

        await ensureLease();

        const updateResult = await Document.updateOne(
            {
                _id: document._id,
                status: "processing",
                workerLeaseId,
                deleting: {
                    $ne: true
                }
            },
            {
                $set: {
                    status: "completed",
                    pageCount: extraction.pageCount,
                    chunkCount: embeddedChunks.length,
                    processedAt: new Date(),
                    processingStartedAt: null,
                    processingError: null,
                    workerLeaseId: null
                }
            }
        );

        if (updateResult.modifiedCount !== 1) {
            throw new Error(
                "Document processing state changed unexpectedly"
            );
        }

        console.log(
            `Document processed successfully: ${document._id}`
        );

        console.log(`Pages: ${extraction.pageCount}`);
        console.log(`Chunks: ${embeddedChunks.length}`);
        console.log(`Embedding model: ${embeddingModel}`);

    } catch (error) {
        console.error(
            `Document processing failed: ${document._id}`,
            error
        );

        if (!leaseLost) {
            try {
                const ownership = await Document.findOne({
                    _id: document._id,
                    status: "processing",
                    workerLeaseId,
                    deleting: {
                        $ne: true
                    }
                }).select("_id");

                if (ownership) {
                    await DocumentChunk.deleteMany({
                        document: document._id
                    });

                    await Document.updateOne(
                        {
                            _id: document._id,
                            status: "processing",
                            workerLeaseId,
                            deleting: {
                                $ne: true
                            }
                        },
                        {
                            $set: {
                                status: "failed",
                                processingStartedAt: null,
                                processingError:
                                    error.publicMessage ||
                                    "Unable to process this PDF. Please try again.",
                                workerLeaseId: null
                            }
                        }
                    );
                }
            } catch (cleanupError) {
                console.error(
                    "Document failure cleanup error:",
                    cleanupError
                );
            }
        }
    } finally {
        if (heartbeat) {
            clearInterval(heartbeat);
        }
    }
};

const claimNextDocument = async () => {
    const staleBefore = new Date(
        Date.now() - LEASE_DURATION
    );

    await Document.updateMany(
        {
            status: "processing",
            deleting: {
                $ne: true
            },
            processingStartedAt: {
                $lt: staleBefore
            },
            processingAttempts: {
                $gte: MAX_ATTEMPTS
            }
        },
        {
            $set: {
                status: "failed",
                processingStartedAt: null,
                processingError:
                    "Processing stopped after repeated worker interruptions.",
                workerLeaseId: null
            }
        }
    );

    const workerLeaseId = crypto.randomUUID();

    const document = await Document.findOneAndUpdate(
        {
            deleting: {
                $ne: true
            },
            $or: [
                {
                    status: "uploaded"
                },
                {
                    status: "processing",
                    processingStartedAt: {
                        $lt: staleBefore
                    },
                    processingAttempts: {
                        $lt: MAX_ATTEMPTS
                    }
                }
            ]
        },
        {
            $set: {
                status: "processing",
                processingStartedAt: new Date(),
                processingError: null,
                workerLeaseId
            },
            $inc: {
                processingAttempts: 1
            }
        },
        {
            returnDocument: "after",
            sort: {
                createdAt: 1
            }
        }
    );

    return document
        ? { document, workerLeaseId }
        : null;
};

export const startWorker = ({ connect = false } = {}) => {
    let running = true;

    const run = async () => {
        if (connect) {
            await connectDB();
        }

        console.log("Document processing worker started");

        while (running) {
            try {
                const job = await claimNextDocument();

                if (!job) {
                    await sleep(POLL_INTERVAL);
                    continue;
                }

                await processDocument(
                    job.document,
                    job.workerLeaseId
                );

            } catch (error) {
                console.error("Worker error:", error);
                await sleep(POLL_INTERVAL);
            }
        }

        console.log("Document processing worker stopped");
    };

    const done = run();

    return {
        done,
        stop: async () => {
            running = false;
            await done;
        }
    };
};

const isMainModule =
    process.argv[1] &&
    pathToFileURL(process.argv[1]).href === import.meta.url;

if (isMainModule) {
    const worker = startWorker({
        connect: true
    });

    const shutdown = async () => {
        await worker.stop();
        process.exit(0);
    };

    process.once("SIGINT", shutdown);
    process.once("SIGTERM", shutdown);

    worker.done.catch((error) => {
        console.error("Worker startup failed:", error);
        process.exit(1);
    });
}
