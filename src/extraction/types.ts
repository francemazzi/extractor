/**
 * Types for document extraction system
 * @module extraction/types
 */

/**
 * Type of extraction field - single value or list of items
 */
export type ExtractionFieldType = 'single' | 'list';

/**
 * Defines a field to extract from a document
 */
export interface ExtractionField {
  /** Unique identifier for the field (used as key in result) */
  key: string;
  /** User-friendly name for the field */
  name: string;
  /** Description to help LLM understand what to extract */
  description: string;
  /** Example values for few-shot learning */
  examples: string[];
  /** Whether this is a single value or list of items */
  type: ExtractionFieldType;
  /** Schema for list items (required when type is 'list') */
  itemSchema?: ExtractionField[];
}

/**
 * Schema defining all fields to extract from a document
 */
export type ExtractionSchema = ExtractionField[];

/**
 * Supported document formats
 */
export type DocumentFormat = 'pdf' | 'image';

/**
 * Document input - can be a Buffer or file path
 */
export type DocumentInput = Buffer | string;

/**
 * Supported image formats for processing
 */
export type ImageFormat = 'png' | 'jpeg' | 'jpg' | 'webp';

/**
 * Configuration options for the extractor
 */
export interface ExtractorOptions {
  /** OpenAI model to use (default: 'gpt-4o') */
  model?: string;
  /** Temperature for LLM (default: 0.1 for deterministic results) */
  temperature?: number;
  /** Maximum tokens for response */
  maxTokens?: number;
  /** Maximum retries on API errors */
  maxRetries?: number;
  /** Whether to include confidence scores */
  includeConfidence?: boolean;
  /** Image quality for PDF to image conversion (1-100) */
  imageQuality?: number;
  /** Maximum image dimension (pixels) for optimization */
  maxImageDimension?: number;
}

/**
 * Default extractor options
 */
export const DEFAULT_EXTRACTOR_OPTIONS: Required<ExtractorOptions> = {
  model: 'gpt-4o',
  temperature: 0.1,
  maxTokens: 4096,
  maxRetries: 3,
  includeConfidence: true,
  imageQuality: 85,
  maxImageDimension: 2048,
};

/**
 * Configuration for document extraction
 */
export interface ExtractionConfig {
  /** OpenAI API key */
  apiKey: string;
  /** Document to extract data from (Buffer or file path) */
  document: DocumentInput;
  /** Schema defining fields to extract */
  schema: ExtractionSchema;
  /** Optional extraction options */
  options?: ExtractorOptions;
}

/**
 * Metadata about the extraction process
 */
export interface ExtractionMetadata {
  /** Number of pages processed (for PDFs) */
  pagesProcessed: number;
  /** Processing time in milliseconds */
  processingTimeMs: number;
  /** Model used for extraction */
  modelUsed: string;
  /** Total tokens used (if available) */
  tokensUsed?: {
    prompt: number;
    completion: number;
    total: number;
  };
  /** Document format detected */
  documentFormat: DocumentFormat;
}

/**
 * Confidence information for extracted data
 */
export interface ConfidenceInfo {
  /** Overall confidence score (0-1) */
  overall: number;
  /** Per-field confidence scores */
  fields: Record<string, number>;
}

/**
 * Result of document extraction
 */
export interface ExtractionResult<T = Record<string, unknown>> {
  /** Extracted data matching the schema */
  data: T;
  /** Confidence scores for the extraction */
  confidence?: ConfidenceInfo;
  /** Metadata about the extraction process */
  metadata: ExtractionMetadata;
  /** Whether extraction was successful */
  success: boolean;
  /** Error message if extraction failed */
  error?: string;
}

/**
 * Processed image ready for LLM
 */
export interface ProcessedImage {
  /** Base64 encoded image data */
  base64: string;
  /** MIME type of the image */
  mimeType: string;
  /** Original page number (for PDFs) */
  pageNumber?: number;
  /** Image dimensions */
  dimensions: {
    width: number;
    height: number;
  };
}

/**
 * Error types for extraction
 */
export type ExtractionErrorType =
  | 'INVALID_SCHEMA'
  | 'INVALID_DOCUMENT'
  | 'API_ERROR'
  | 'PARSING_ERROR'
  | 'VALIDATION_ERROR'
  | 'RATE_LIMIT'
  | 'TIMEOUT'
  | 'UNKNOWN';

/**
 * Custom error for extraction failures
 */
export class ExtractionError extends Error {
  constructor(
    message: string,
    public readonly type: ExtractionErrorType,
    public readonly details?: unknown
  ) {
    super(message);
    this.name = 'ExtractionError';
  }
}

/**
 * State for LangGraph workflow
 */
export interface ExtractionState {
  /** Original document input */
  document: DocumentInput;
  /** Extraction schema */
  schema: ExtractionSchema;
  /** Extractor options */
  options: Required<ExtractorOptions>;
  /** API key */
  apiKey: string;
  /** Detected document format */
  documentFormat?: DocumentFormat;
  /** Processed images ready for LLM */
  images: ProcessedImage[];
  /** Raw LLM response */
  rawResponse?: string;
  /** Parsed extraction data */
  extractedData?: Record<string, unknown>;
  /** Confidence information */
  confidence?: ConfidenceInfo;
  /** Any errors that occurred */
  error?: ExtractionError;
  /** Processing start time */
  startTime: number;
}
