
import { PDFParse } from "pdf-parse";

const MAX_PAGES = 200;
const MAX_EXTRACTED_CHARACTERS = 2000000;

const cleanText = (text) => {
    return text
        .replace(/\u0000/g, "")
        .replace(/\r\n?/g, "\n")
        .replace(/[ \t]+/g, " ")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
};

export const extractPDFPages = async (buffer) => {
    const parser = new PDFParse({
        data: new Uint8Array(buffer)
    });

    try {
        const info = await parser.getInfo();

        if (!info.total || info.total < 1) {
            throw new Error("PDF contains no readable pages");
        }

        if (info.total > MAX_PAGES) {
            throw new Error(
                `PDF cannot contain more than ${MAX_PAGES} pages`
            );
        }

        const result = await parser.getText();

        const pages = result.pages.map((page) => ({
            pageNumber: page.num,
            text: cleanText(page.text)
        }));

        const totalCharacters = pages.reduce(
            (total, page) => total + page.text.length,
            0
        );

        if (totalCharacters > MAX_EXTRACTED_CHARACTERS) {
            throw new Error(
                "Extracted PDF text exceeds the allowed limit"
            );
        }

        const readablePages = pages.filter(
            (page) => page.text.length > 0
        );

        if (readablePages.length === 0) {
            const error = new Error(
                "No selectable text was found in this PDF. Scanned PDFs require OCR."
            );

            error.publicMessage = error.message;
            throw error;
        }

        return {
            pages,
            pageCount: info.total,
            totalCharacters
        };

    } finally {
        await parser.destroy();
    }
};
