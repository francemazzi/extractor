/**
 * LangGraph state definition for extraction workflow
 * @module extraction/graph/state
 */

import { Annotation } from '@langchain/langgraph';
import type {
  DocumentInput,
  ExtractionSchema,
  ExtractorOptions,
  DocumentFormat,
  ProcessedImage,
  ConfidenceInfo,
} from '../types';
import { ExtractionError, DEFAULT_EXTRACTOR_OPTIONS } from '../types';

/**
 * Extraction workflow state using LangGraph Annotation
 */
export const ExtractionStateAnnotation = Annotation.Root({
  // Input fields
  document: Annotation<DocumentInput>,
  schema: Annotation<ExtractionSchema>,
  options: Annotation<Required<ExtractorOptions>>,
  apiKey: Annotation<string>,

  // Processing fields
  documentFormat: Annotation<DocumentFormat | undefined>,
  documentText: Annotation<string | undefined>,
  images: Annotation<ProcessedImage[]>({
    reducer: (current, update) => {
      if (!current) return update || [];
      if (!update) return current;
      return [...current, ...update];
    },
  }),
  pageCount: Annotation<number>,

  // Output fields
  rawResponse: Annotation<string | undefined>,
  extractedData: Annotation<Record<string, unknown> | undefined>,
  confidence: Annotation<ConfidenceInfo | undefined>,

  // Error handling
  error: Annotation<ExtractionError | undefined>,

  // Metadata
  startTime: Annotation<number>,
  tokensUsed: Annotation<
    { prompt: number; completion: number; total: number } | undefined
  >,
});

/**
 * Type for the extraction state
 */
export type ExtractionGraphState = typeof ExtractionStateAnnotation.State;

/**
 * Creates the initial state for extraction workflow
 */
export const createInitialState = (
  document: DocumentInput,
  schema: ExtractionSchema,
  apiKey: string,
  options?: ExtractorOptions
): ExtractionGraphState => ({
  document,
  schema,
  apiKey,
  options: {
    ...DEFAULT_EXTRACTOR_OPTIONS,
    ...options,
  },
  documentFormat: undefined,
  documentText: undefined,
  images: [],
  pageCount: 0,
  rawResponse: undefined,
  extractedData: undefined,
  confidence: undefined,
  error: undefined,
  startTime: Date.now(),
  tokensUsed: undefined,
});
