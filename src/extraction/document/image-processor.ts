/**
 * Image processing utilities for document extraction
 * @module extraction/document/image-processor
 */

import sharp from 'sharp';
import * as fs from 'fs/promises';
import * as path from 'path';
import type { ProcessedImage, ExtractorOptions } from '../types';
import { ExtractionError, DEFAULT_EXTRACTOR_OPTIONS } from '../types';

/**
 * Supported image MIME types
 */
const SUPPORTED_MIME_TYPES: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
};

/**
 * Checks if a file is a supported image format
 */
export const isSupportedImage = (filePath: string): boolean => {
  const ext = path.extname(filePath).toLowerCase();
  return ext in SUPPORTED_MIME_TYPES;
};

/**
 * Gets the MIME type for an image file
 */
export const getMimeType = (filePath: string): string => {
  const ext = path.extname(filePath).toLowerCase();
  return SUPPORTED_MIME_TYPES[ext] || 'image/png';
};

/**
 * Detects MIME type from buffer
 */
export const detectMimeTypeFromBuffer = async (
  buffer: Buffer
): Promise<string> => {
  const metadata = await sharp(buffer).metadata();
  const format = metadata.format || 'png';

  const mimeMap: Record<string, string> = {
    png: 'image/png',
    jpeg: 'image/jpeg',
    jpg: 'image/jpeg',
    webp: 'image/webp',
    gif: 'image/gif',
  };

  return mimeMap[format] || 'image/png';
};

/**
 * Optimizes an image for Vision API
 * - Resizes if larger than maxDimension
 * - Compresses to reduce size
 * - Converts to base64
 */
export const optimizeImage = async (
  input: Buffer | string,
  options: Pick<ExtractorOptions, 'maxImageDimension' | 'imageQuality'> = {}
): Promise<ProcessedImage> => {
  const maxDimension =
    options.maxImageDimension || DEFAULT_EXTRACTOR_OPTIONS.maxImageDimension;
  const quality =
    options.imageQuality || DEFAULT_EXTRACTOR_OPTIONS.imageQuality;

  try {
    // Load image from buffer or file path
    const imageBuffer =
      typeof input === 'string' ? await fs.readFile(input) : input;

    // Get original metadata
    const metadata = await sharp(imageBuffer).metadata();

    if (!metadata.width || !metadata.height) {
      throw new ExtractionError(
        'Unable to read image dimensions',
        'INVALID_DOCUMENT'
      );
    }

    // Calculate new dimensions maintaining aspect ratio
    let newWidth = metadata.width;
    let newHeight = metadata.height;

    if (metadata.width > maxDimension || metadata.height > maxDimension) {
      if (metadata.width > metadata.height) {
        newWidth = maxDimension;
        newHeight = Math.round(
          (metadata.height / metadata.width) * maxDimension
        );
      } else {
        newHeight = maxDimension;
        newWidth = Math.round(
          (metadata.width / metadata.height) * maxDimension
        );
      }
    }

    // Process image
    const processedBuffer = await sharp(imageBuffer)
      .resize(newWidth, newHeight, {
        fit: 'inside',
        withoutEnlargement: true,
      })
      .jpeg({ quality })
      .toBuffer();

    // Convert to base64
    const base64 = processedBuffer.toString('base64');

    return {
      base64,
      mimeType: 'image/jpeg', // We convert to JPEG for consistency
      dimensions: {
        width: newWidth,
        height: newHeight,
      },
    };
  } catch (error) {
    if (error instanceof ExtractionError) {
      throw error;
    }

    throw new ExtractionError(
      `Failed to process image: ${error instanceof Error ? error.message : 'Unknown error'}`,
      'INVALID_DOCUMENT',
      error
    );
  }
};

/**
 * Processes multiple images in parallel
 */
export const processImages = async (
  inputs: Array<Buffer | string>,
  options: Pick<ExtractorOptions, 'maxImageDimension' | 'imageQuality'> = {}
): Promise<ProcessedImage[]> => {
  const results = await Promise.all(
    inputs.map(async (input, index) => {
      const processed = await optimizeImage(input, options);
      return {
        ...processed,
        pageNumber: index + 1,
      };
    })
  );

  return results;
};

/**
 * Validates that input is a valid image
 */
export const validateImageInput = async (
  input: Buffer | string
): Promise<void> => {
  try {
    if (typeof input === 'string') {
      // Check file exists
      await fs.access(input);

      // Check file extension
      if (!isSupportedImage(input)) {
        throw new ExtractionError(
          `Unsupported image format: ${path.extname(input)}`,
          'INVALID_DOCUMENT'
        );
      }
    }

    // Try to read metadata to validate it's a real image
    const buffer = typeof input === 'string' ? await fs.readFile(input) : input;
    await sharp(buffer).metadata();
  } catch (error) {
    if (error instanceof ExtractionError) {
      throw error;
    }

    throw new ExtractionError(
      `Invalid image input: ${error instanceof Error ? error.message : 'Unknown error'}`,
      'INVALID_DOCUMENT',
      error
    );
  }
};

/**
 * Creates a data URL from a processed image
 */
export const toDataUrl = (image: ProcessedImage): string => {
  return `data:${image.mimeType};base64,${image.base64}`;
};
