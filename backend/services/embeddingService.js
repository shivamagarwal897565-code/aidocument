
import { pipeline } from "@huggingface/transformers";

const MODEL_NAME =
    process.env.EMBEDDING_MODEL ||
    "onnx-community/all-MiniLM-L6-v2-ONNX";

const EMBEDDING_DIMENSIONS = Number(
    process.env.EMBEDDING_DIMENSIONS || 384
);

const BATCH_SIZE = Number(
    process.env.EMBEDDING_BATCH_SIZE || 8
);

if (
    !Number.isInteger(EMBEDDING_DIMENSIONS) ||
    EMBEDDING_DIMENSIONS <= 0
) {
    throw new Error("Invalid EMBEDDING_DIMENSIONS configuration");
}

if (
    !Number.isInteger(BATCH_SIZE) ||
    BATCH_SIZE < 1 ||
    BATCH_SIZE > 32
) {
    throw new Error("EMBEDDING_BATCH_SIZE must be between 1 and 32");
}

let extractorPromise = null;
let inferenceQueue = Promise.resolve();

const getExtractor = async () => {
    if (!extractorPromise) {
        extractorPromise = pipeline(
            "feature-extraction",
            MODEL_NAME
        ).catch((error) => {
            extractorPromise = null;

            console.error("Embedding model loading failed:", error);

            throw new Error(
                "Unable to load the embedding model"
            );
        });
    }

    return extractorPromise;
};

const validateTexts = (texts) => {
    if (!Array.isArray(texts) || texts.length === 0) {
        throw new Error("At least one text is required");
    }

    if (
        texts.some(
            (text) =>
                typeof text !== "string" ||
                text.trim().length === 0
        )
    ) {
        throw new Error("Embedding input contains empty text");
    }
};

const validateVector = (vector) => {
    if (
        !Array.isArray(vector) ||
        vector.length !== EMBEDDING_DIMENSIONS ||
        vector.some((value) => !Number.isFinite(value))
    ) {
        throw new Error("Invalid embedding generated");
    }

    return vector;
};

const processEmbeddingBatches = async (texts) => {
    const extractor = await getExtractor();
    const embeddings = [];

    for (
        let index = 0;
        index < texts.length;
        index += BATCH_SIZE
    ) {
        const batch = texts.slice(
            index,
            index + BATCH_SIZE
        );

        const output = await extractor(batch, {
            pooling: "mean",
            normalize: true
        });

        const vectors = output.tolist();

        if (vectors.length !== batch.length) {
            throw new Error("Embedding batch size mismatch");
        }

        for (const vector of vectors) {
            embeddings.push(validateVector(vector));
        }
    }

    return embeddings;
};

export const generateEmbeddings = async (texts) => {
    validateTexts(texts);

    const task = inferenceQueue.then(() =>
        processEmbeddingBatches(texts)
    );

    inferenceQueue = task.catch(() => {});

    return task;
};

export const getEmbeddingDimensions = () => {
    return EMBEDDING_DIMENSIONS;
};

export const getEmbeddingModel = () => {
    return MODEL_NAME;
};

export const warmupEmbeddingModel = async () => {
    await getExtractor();

    return true;
};
