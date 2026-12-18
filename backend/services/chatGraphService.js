
import {
    Annotation,
    StateGraph,
    START,
    END
} from "@langchain/langgraph";

import {
    SystemMessage,
    HumanMessage
} from "@langchain/core/messages";

import { getLLM } from "./llmService.js";

import {
    generateEmbeddings
} from "./embeddingService.js";

import {
    searchDocumentChunks
} from "./vectorSearchService.js";

import {
    generateRAGAnswer
} from "./ragService.js";

const ChatState = Annotation.Root({
    question: Annotation(),
    history: Annotation(),
    userId: Annotation(),
    documentId: Annotation(),
    standaloneQuestion: Annotation(),
    retrievedChunks: Annotation(),
    result: Annotation()
});

const getText = (content) => {
    if (typeof content === "string") {
        return content.trim();
    }

    if (Array.isArray(content)) {
        return content
            .filter((item) => item.type === "text")
            .map((item) => item.text)
            .join("\n")
            .trim();
    }

    return "";
};

const contextualizeQuestion = async (state) => {
    if (!state.history || state.history.length === 0) {
        return {
            standaloneQuestion: state.question
        };
    }

    const historyText = state.history
        .map((message) => {
            const role = message.role === "assistant"
                ? "Assistant"
                : "User";

            return `${role}: ${message.content}`;
        })
        .join("\n");

    const model = getLLM();

    const response = await model.invoke([
        new SystemMessage(
            "Rewrite the latest user question as a standalone question using the conversation history only when needed. Preserve its meaning. Do not answer it. Return only the rewritten question. If no rewrite is needed, return the original question."
        ),
        new HumanMessage(
            `Conversation history:\n${historyText}\n\nLatest question:\n${state.question}`
        )
    ]);

    const rewrittenQuestion = getText(response.content);

    return {
        standaloneQuestion:
            rewrittenQuestion.length >= 2 &&
            rewrittenQuestion.length <= 1500
                ? rewrittenQuestion
                : state.question
    };
};

const retrieveChunks = async (state) => {
    const [queryEmbedding] = await generateEmbeddings([
        state.standaloneQuestion
    ]);

    const retrievedChunks = await searchDocumentChunks({
        queryEmbedding,
        userId: state.userId,
        documentId: state.documentId,
        limit: 6
    });

    return {
        retrievedChunks
    };
};

const generateAnswer = async (state) => {
    const result = await generateRAGAnswer(
        state.standaloneQuestion,
        state.retrievedChunks
    );

    return {
        result
    };
};

const workflow = new StateGraph(ChatState)
    .addNode("contextualize", contextualizeQuestion)
    .addNode("retrieve", retrieveChunks)
    .addNode("answer", generateAnswer)
    .addEdge(START, "contextualize")
    .addEdge("contextualize", "retrieve")
    .addEdge("retrieve", "answer")
    .addEdge("answer", END);

const chatGraph = workflow.compile();

export const runChatGraph = async ({
    question,
    history,
    userId,
    documentId
}) => {
    const result = await chatGraph.invoke({
        question,
        history,
        userId,
        documentId
    });

    return {
        standaloneQuestion: result.standaloneQuestion,
        retrievedChunks: result.retrievedChunks,
        answer: result.result.answer,
        sources: result.result.sources
    };
};
