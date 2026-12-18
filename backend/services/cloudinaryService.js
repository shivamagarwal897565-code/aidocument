
import { Readable } from "stream";
import cloudinary from "../config/cloudinary.js";

const MAX_PDF_SIZE = 10 * 1024 * 1024;

export const uploadPDFToCloudinary = (buffer, publicId) => {
    return new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
            {
                resource_type: "raw",
                type: "authenticated",
                public_id: publicId,
                overwrite: false,
                unique_filename: false
            },
            (error, result) => {
                if (error) {
                    return reject(error);
                }

                resolve(result);
            }
        );

        Readable.from(buffer).pipe(uploadStream);
    });
};

export const deletePDFFromCloudinary = async (publicId) => {
    return cloudinary.uploader.destroy(publicId, {
        resource_type: "raw",
        type: "authenticated",
        invalidate: true
    });
};

export const generatePDFDownloadUrl = (
    publicId,
    originalName
) => {
    const expiresAt = Math.floor(Date.now() / 1000) + 300;

    return cloudinary.utils.private_download_url(
        publicId,
        "pdf",
        {
            resource_type: "raw",
            type: "authenticated",
            expires_at: expiresAt,
            attachment: true,
            target_filename: originalName
        }
    );
};

export const downloadPDFBuffer = async (publicId) => {
    const downloadUrl = generatePDFDownloadUrl(
        publicId,
        "document.pdf"
    );

    const response = await fetch(downloadUrl, {
        signal: AbortSignal.timeout(30000)
    });

    if (!response.ok) {
        throw new Error("Unable to retrieve PDF from Cloudinary");
    }

    const contentLength = Number(
        response.headers.get("content-length") || 0
    );

    if (contentLength > MAX_PDF_SIZE) {
        throw new Error("PDF exceeds the processing size limit");
    }

    const arrayBuffer = await response.arrayBuffer();

    if (arrayBuffer.byteLength > MAX_PDF_SIZE) {
        throw new Error("PDF exceeds the processing size limit");
    }

    const buffer = Buffer.from(arrayBuffer);

    if (buffer.subarray(0, 5).toString() !== "%PDF-") {
        throw new Error("Retrieved file is not a valid PDF");
    }

    return buffer;
};
