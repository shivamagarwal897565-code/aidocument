
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";

const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: 1000,
    chunkOverlap: 150,
    separators: ["\n\n", "\n", " ", ""]
});

const MAX_CHUNKS = 5000;

export const createDocumentChunks = async (
    pages,
    userId,
    documentId
) => {
    const chunks = [];

    for (const page of pages) {
        if (!page.text) {
            continue;
        }

        const pageChunks = await splitter.splitText(page.text);

        for (const content of pageChunks) {
            const cleanedContent = content.trim();

            if (!cleanedContent) {
                continue;
            }

            chunks.push({
                user: userId,
                document: documentId,
                chunkIndex: chunks.length,
                pageNumber: page.pageNumber,
                content: cleanedContent,
                charCount: cleanedContent.length
            });

            if (chunks.length > MAX_CHUNKS) {
                throw new Error(
                    `PDF produces more than ${MAX_CHUNKS} chunks`
                );
            }
        }
    }

    if (chunks.length === 0) {
        throw new Error("No text chunks could be created");
    }

    return chunks;
};
