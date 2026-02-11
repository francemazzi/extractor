/**
 * PDF processing utilities for document extraction
 * @module extraction/document/pdf-processor
 */

import * as fs from "fs/promises";
import * as path from "path";
import * as os from "os";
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
 * Minimum characters per page to consider text extraction useful.
 * Below this threshold, the PDF is likely scanned and needs image conversion.
 */
const MIN_CHARS_PER_PAGE = 50;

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
 * Converts PDF pages to JPEG images using pdftoppm (poppler-utils).
 * Requires `pdftoppm` to be installed on the system.
 */
const convertPdfToImages = async (
  pdfPath: string,
  options: Pick<ExtractorOptions, "maxImageDimension" | "imageQuality"> = {},
): Promise<ProcessedImage[]> => {
  const { execFile } = await import("child_process");
  const { promisify } = await import("util");
  const execFileAsync = promisify(execFile);

  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "extractify-"));

  try {
    // Use pdftoppm to convert PDF pages to JPEG
    // -jpeg: output JPEG format
    // -r 200: 200 DPI (good balance of quality and size)
    await execFileAsync("pdftoppm", [
      "-jpeg",
      "-r", "200",
      pdfPath,
      path.join(tmpDir, "page"),
    ]);

    // Read generated images
    const files = await fs.readdir(tmpDir);
    const imageFiles = files
      .filter((f) => f.endsWith(".jpg"))
      .sort();

    const images: ProcessedImage[] = [];
    for (let i = 0; i < imageFiles.length; i++) {
      const imgPath = path.join(tmpDir, imageFiles[i]);
      const processed = await optimizeImage(imgPath, options);
      images.push({
        ...processed,
        pageNumber: i + 1,
      });
    }

    return images;
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
  }
};

/**
 * Checks if extracted text is meaningful enough for text-based extraction.
 * Scanned PDFs often yield very little or no text.
 */
const hasUsefulText = (text: string, pageCount: number): boolean => {
  const stripped = text.replace(/\s+/g, "").trim();
  return stripped.length >= MIN_CHARS_PER_PAGE * pageCount;
};

/**
 * Processes a PDF: extracts text and converts to images if text is insufficient.
 * Uses pdftoppm (poppler-utils) for image conversion on scanned PDFs.
 */
export const processPdf = async (
  input: Buffer | string,
  options: Pick<ExtractorOptions, "maxImageDimension" | "imageQuality"> = {},
): Promise<PdfProcessingResult> => {
  try {
    const buffer = await validatePdfInput(input);
    const pdfParse = getPdfParse();
    const pdfData = await pdfParse(buffer);

    // If text extraction is sufficient, return text-only result
    if (hasUsefulText(pdfData.text, pdfData.numpages)) {
      return {
        totalPages: pdfData.numpages,
        text: pdfData.text,
        images: [],
      };
    }

    // Text is insufficient (likely a scanned PDF) → convert to images
    // We need a file path for pdf-poppler, so write buffer to a temp file if needed
    let pdfPath: string;
    let tmpFile: string | null = null;

    if (typeof input === "string") {
      pdfPath = input;
    } else {
      tmpFile = path.join(os.tmpdir(), `extractify-${Date.now()}.pdf`);
      await fs.writeFile(tmpFile, buffer);
      pdfPath = tmpFile;
    }

    try {
      const images = await convertPdfToImages(pdfPath, options);
      return {
        totalPages: pdfData.numpages,
        text: pdfData.text || undefined,
        images,
      };
    } finally {
      if (tmpFile) {
        await fs.unlink(tmpFile).catch(() => {});
      }
    }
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
