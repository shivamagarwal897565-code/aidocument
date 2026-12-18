
import { ChatGroq } from "@langchain/groq";

const getModel = () => {
    if (!process.env.GROQ_API_KEY) {
        throw new Error("GROQ_API_KEY is not configured");
    }

    if (!process.env.GROQ_MODEL) {
        throw new Error("GROQ_MODEL is not configured");
    }

    return new ChatGroq({
        apiKey: process.env.GROQ_API_KEY,
        model: process.env.GROQ_MODEL,
        temperature: Number(
            process.env.GROQ_TEMPERATURE || 0
        ),
        maxTokens: Number(
            process.env.GROQ_MAX_TOKENS || 1200
        ),
        maxRetries: 2,
        timeout: 30000
    });
};

let modelInstance;

export const getLLM = () => {
    if (!modelInstance) {
        modelInstance = getModel();
    }

    return modelInstance;
};
