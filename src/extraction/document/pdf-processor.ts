/**
 * PDF processing utilities for document extraction
 * @module extraction/document/pdf-processor
 */

import * as fs from "fs/promises";
import * as path from "path";
import type { ProcessedImage, ExtractorOptions } from "../types";
import { ExtractionError } from "../types";
import { optimizeImage } from "./image-processor";

// Type for pdf-parse module
type PdfParseResult = {
  numpages: number;
  text: string;
  info: Record<string, unknown>;
};

type PdfParseFn = (buffer: Buffer) => Promise<PdfParseResult>;

// Lazy-loaded pdf-parse function
let pdfParseModule: PdfParseFn | null = null;

// Load pdf-parse module
const getPdfParse = (): PdfParseFn => {
  if (!pdfParseModule) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    pdfParseModule = require("pdf-parse") as PdfParseFn;
  }
  return pdfParseModule;
};

/**
 * PDF processing result
 */
export interface PdfProcessingResult {
  /** Total number of pages in the PDF */
  totalPages: number;
  /** Extracted text from PDF (if available) */
  text?: string;
  /** Processed images for each page */
  images: ProcessedImage[];
}

/**
 * Checks if a file is a PDF based on extension
 */
export const isPdfFile = (filePath: string): boolean => {
  return path.extname(filePath).toLowerCase() === ".pdf";
};

/**
 * Checks if a buffer is a PDF by checking magic bytes
 */
export const isPdfBuffer = (buffer: Buffer): boolean => {
  // PDF files start with %PDF
  return buffer.slice(0, 4).toString() === "%PDF";
};

/**
 * Validates PDF input
 */
export const validatePdfInput = async (
  input: Buffer | string,
): Promise<Buffer> => {
  try {
    const buffer = typeof input === "string" ? await fs.readFile(input) : input;

    if (!isPdfBuffer(buffer)) {
      throw new ExtractionError(
        "Input is not a valid PDF file",
        "INVALID_DOCUMENT",
      );
    }

    return buffer;
  } catch (error) {
    if (error instanceof ExtractionError) {
      throw error;
    }

    throw new ExtractionError(
      `Failed to read PDF: ${error instanceof Error ? error.message : "Unknown error"}`,
      "INVALID_DOCUMENT",
      error,
    );
  }
};

/**
 * Extracts text content from a PDF
 * Note: This is a fallback when image-based extraction is not needed
 */
export const extractPdfText = async (
  input: Buffer | string,
): Promise<string> => {
  try {
    const buffer = await validatePdfInput(input);
    const pdfParse = getPdfParse();
    const data = await pdfParse(buffer);
    return data.text;
  } catch (error) {
    if (error instanceof ExtractionError) {
      throw error;
    }

    throw new ExtractionError(
      `Failed to extract PDF text: ${error instanceof Error ? error.message : "Unknown error"}`,
      "PARSING_ERROR",
      error,
    );
  }
};

/**
 * Gets PDF metadata and page count
 */
export const getPdfInfo = async (
  input: Buffer | string,
): Promise<{ pageCount: number; info: Record<string, unknown> }> => {
  try {
    const buffer = await validatePdfInput(input);
    const pdfParse = getPdfParse();
    const data = await pdfParse(buffer);

    return {
      pageCount: data.numpages,
      info: data.info || {},
    };
  } catch (error) {
    if (error instanceof ExtractionError) {
      throw error;
    }

    throw new ExtractionError(
      `Failed to get PDF info: ${error instanceof Error ? error.message : "Unknown error"}`,
      "PARSING_ERROR",
      error,
    );
  }
};

/**
 * Converts PDF pages to images using pdf-poppler or similar
 *
 * Note: For full PDF to image conversion, you would need additional
 * native dependencies like pdf-poppler, pdf2pic, or canvas.
 * This implementation uses pdf-parse for text extraction and
 * assumes the document is already processable by the Vision API.
 *
 * For production use, consider:
 * - pdf-poppler (requires poppler-utils installed)
 * - pdf2pic (requires GraphicsMagick/ImageMagick)
 * - @pdfjs-dist with canvas rendering
 */
export const processPdf = async (
  input: Buffer | string,
  _options: Pick<ExtractorOptions, "maxImageDimension" | "imageQuality"> = {},
): Promise<PdfProcessingResult> => {
  try {
    const buffer = await validatePdfInput(input);
    const pdfParse = getPdfParse();
    const pdfData = await pdfParse(buffer);

    // For now, we'll return the PDF info and text
    // In a full implementation, you would convert each page to an image

    // Create a placeholder that indicates PDF processing
    // The actual Vision API can accept PDFs directly in some cases,
    // or you would need native tools for conversion

    return {
      totalPages: pdfData.numpages,
      text: pdfData.text,
      images: [], // Would be populated by actual PDF-to-image conversion
    };
  } catch (error) {
    if (error instanceof ExtractionError) {
      throw error;
    }

    throw new ExtractionError(
      `Failed to process PDF: ${error instanceof Error ? error.message : "Unknown error"}`,
      "PARSING_ERROR",
      error,
    );
  }
};

/**
 * Processes a document (PDF or image) and returns processed images
 * This is the main entry point for document processing
 */
export const processDocument = async (
  input: Buffer | string,
  options: Pick<ExtractorOptions, "maxImageDimension" | "imageQuality"> = {},
): Promise<{
  format: "pdf" | "image";
  images: ProcessedImage[];
  text?: string;
  pageCount: number;
}> => {
  // Determine if input is PDF
  const isPdf =
    typeof input === "string" ? isPdfFile(input) : isPdfBuffer(input);

  if (isPdf) {
    const result = await processPdf(input, options);
    return {
      format: "pdf",
      images: result.images,
      text: result.text,
      pageCount: result.totalPages,
    };
  }

  // Process as image
  const processedImage = await optimizeImage(input, options);
  return {
    format: "image",
    images: [{ ...processedImage, pageNumber: 1 }],
    pageCount: 1,
  };
};
