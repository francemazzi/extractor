/**
 * Document Extraction Module
 * 
 * A powerful document data extraction system using LangChain, LangGraph, and OpenAI Vision API.
 * 
 * @module extraction
 * @example
 * ```typescript
 * import { extractFromDocument, createSimpleSchema, createListField } from '@frasma-studio/extractor';
 * 
 * // Simple extraction
 * const result = await extractFromDocument({
 *   apiKey: 'sk-...',
 *   document: pdfBuffer,
 *   schema: [
 *     { key: 'name', name: 'Name', description: 'Full name', examples: ['John Doe'], type: 'single' }
 *   ]
 * });
 * 
 * // With list fields (e.g., invoice items)
 * const invoiceResult = await extractFromDocument({
 *   apiKey: 'sk-...',
 *   document: './invoice.pdf',
 *   schema: [
 *     { key: 'invoiceNumber', name: 'Invoice Number', description: 'Invoice ID', examples: [], type: 'single' },
 *     createListField('items', 'Items', 'Products purchased', [
 *       { key: 'name', description: 'Product name' },
 *       { key: 'quantity', description: 'Quantity' },
 *       { key: 'price', description: 'Unit price' }
 *     ])
 *   ]
 * });
 * ```
 */

// Types
export type {
  ExtractionField,
  ExtractionFieldType,
  ExtractionSchema,
  DocumentFormat,
  DocumentInput,
  ImageFormat,
  ExtractorOptions,
  ExtractionConfig,
  ExtractionMetadata,
  ConfidenceInfo,
  ExtractionResult,
  ProcessedImage,
  ExtractionErrorType,
  ExtractionState,
} from './types';

export { ExtractionError, DEFAULT_EXTRACTOR_OPTIONS } from './types';

// Schema utilities
export {
  validateSchema,
  generateJsonStructure,
  generateResultValidator,
  validateExtractedData,
  getAllFieldKeys,
  createSimpleSchema,
  createListField,
  extractionSchemaValidator,
} from './schema';

// Document processing
export {
  optimizeImage,
  processImages,
  validateImageInput,
  isSupportedImage,
  getMimeType,
  toDataUrl,
} from './document/image-processor';

export {
  isPdfFile,
  isPdfBuffer,
  validatePdfInput,
  extractPdfText,
  getPdfInfo,
  processPdf,
  processDocument,
} from './document/pdf-processor';

// LLM utilities
export {
  SYSTEM_PROMPT,
  buildExtractionPrompt,
  buildMultiPagePrompt,
  buildTextExtractionPrompt,
  buildConfidencePrompt,
  buildUserMessage,
} from './llm/prompt-builder';

export {
  createOpenAIModel,
  parseJsonResponse,
  extractWithVision,
  extractFromText,
  getConfidenceScores,
} from './llm/openai-extractor';

// Workflow
export {
  ExtractionStateAnnotation,
  createInitialState,
} from './graph/state';

export {
  createExtractionWorkflow,
  runExtractionWorkflow,
  createExtractor,
} from './graph/workflow';

export type { Extractor } from './graph/workflow';

// Re-export graph state type
export type { ExtractionGraphState } from './graph/state';

import type { ExtractionConfig, ExtractionResult } from './types';
import { runExtractionWorkflow } from './graph/workflow';

/**
 * Main extraction function - extracts data from a document based on the provided schema.
 * 
 * This is the primary entry point for document extraction. It handles:
 * - PDF and image documents
 * - Single values and list fields
 * - Validation and error handling
 * - Confidence scoring (optional)
 * 
 * @param config - Extraction configuration
 * @returns Extraction result with data, confidence, and metadata
 * 
 * @example
 * ```typescript
 * // Extract from a PDF file
 * const result = await extractFromDocument({
 *   apiKey: process.env.OPENAI_API_KEY,
 *   document: './document.pdf',
 *   schema: [
 *     { key: 'title', name: 'Title', description: 'Document title', examples: [], type: 'single' },
 *     { key: 'date', name: 'Date', description: 'Document date', examples: ['2024-01-15'], type: 'single' }
 *   ],
 *   options: {
 *     model: 'gpt-4o',
 *     temperature: 0.1,
 *     includeConfidence: true
 *   }
 * });
 * 
 * if (result.success) {
 *   console.log('Extracted:', result.data);
 *   console.log('Confidence:', result.confidence?.overall);
 * } else {
 *   console.error('Error:', result.error);
 * }
 * ```
 * 
 * @example
 * ```typescript
 * // Extract with list fields (invoice)
 * interface InvoiceData {
 *   invoiceNumber: string;
 *   customer: string;
 *   items: Array<{
 *     product: string;
 *     quantity: string;
 *     price: string;
 *   }>;
 *   total: string;
 * }
 * 
 * const result = await extractFromDocument<InvoiceData>({
 *   apiKey: 'sk-...',
 *   document: invoiceBuffer,
 *   schema: [
 *     { key: 'invoiceNumber', name: 'Invoice Number', description: 'Invoice ID', examples: ['INV-001'], type: 'single' },
 *     { key: 'customer', name: 'Customer', description: 'Customer name', examples: [], type: 'single' },
 *     {
 *       key: 'items',
 *       name: 'Items',
 *       description: 'Line items',
 *       examples: [],
 *       type: 'list',
 *       itemSchema: [
 *         { key: 'product', name: 'Product', description: 'Product name', examples: [], type: 'single' },
 *         { key: 'quantity', name: 'Quantity', description: 'Qty', examples: [], type: 'single' },
 *         { key: 'price', name: 'Price', description: 'Unit price', examples: [], type: 'single' }
 *       ]
 *     },
 *     { key: 'total', name: 'Total', description: 'Total amount', examples: [], type: 'single' }
 *   ]
 * });
 * 
 * // result.data is typed as InvoiceData
 * ```
 */
export const extractFromDocument = async <T = Record<string, unknown>>(
  config: ExtractionConfig
): Promise<ExtractionResult<T>> => {
  return runExtractionWorkflow<T>(
    config.document,
    config.schema,
    config.apiKey,
    config.options
  );
};

/**
 * Creates a reusable extractor with pre-configured API key and options.
 * 
 * Use this when you need to extract from multiple documents with the same configuration.
 * 
 * @param apiKey - OpenAI API key
 * @param defaultOptions - Default extraction options
 * @returns Extractor instance with extract method
 * 
 * @example
 * ```typescript
 * // Create a reusable extractor
 * const extractor = createDocumentExtractor(process.env.OPENAI_API_KEY, {
 *   model: 'gpt-4o',
 *   includeConfidence: true
 * });
 * 
 * // Extract from multiple documents
 * const result1 = await extractor.extract(doc1, schema);
 * const result2 = await extractor.extract(doc2, schema);
 * ```
 */
export { createExtractor as createDocumentExtractor } from './graph/workflow';
