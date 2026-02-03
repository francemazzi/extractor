/**
 * LangGraph workflow for document extraction
 * @module extraction/graph/workflow
 */

import { StateGraph, END, START } from '@langchain/langgraph';
import { ExtractionStateAnnotation, type ExtractionGraphState, createInitialState } from './state';
import {
  validateInputNode,
  processDocumentNode,
  extractDataNode,
  validateResultNode,
  calculateConfidenceNode,
  shouldContinue,
  shouldCalculateConfidence,
} from './nodes';
import type {
  DocumentInput,
  ExtractionSchema,
  ExtractorOptions,
  ExtractionResult,
  ExtractionMetadata,
} from '../types';
import { DEFAULT_EXTRACTOR_OPTIONS } from '../types';

/**
 * Node names for the workflow
 */
const NODES = {
  VALIDATE_INPUT: 'validateInput',
  PROCESS_DOCUMENT: 'processDocument',
  EXTRACT_DATA: 'extractData',
  VALIDATE_RESULT: 'validateResult',
  CALCULATE_CONFIDENCE: 'calculateConfidence',
} as const;

/**
 * Creates the extraction workflow graph
 */
// eslint-disable-next-line @typescript-eslint/explicit-function-return-type
export const createExtractionWorkflow = () => {
  const workflow = new StateGraph(ExtractionStateAnnotation)
    // Add nodes
    .addNode(NODES.VALIDATE_INPUT, validateInputNode)
    .addNode(NODES.PROCESS_DOCUMENT, processDocumentNode)
    .addNode(NODES.EXTRACT_DATA, extractDataNode)
    .addNode(NODES.VALIDATE_RESULT, validateResultNode)
    .addNode(NODES.CALCULATE_CONFIDENCE, calculateConfidenceNode)

    // Define edges
    .addEdge(START, NODES.VALIDATE_INPUT)
    .addConditionalEdges(NODES.VALIDATE_INPUT, shouldContinue, {
      continue: NODES.PROCESS_DOCUMENT,
      error: END,
    })
    .addConditionalEdges(NODES.PROCESS_DOCUMENT, shouldContinue, {
      continue: NODES.EXTRACT_DATA,
      error: END,
    })
    .addConditionalEdges(NODES.EXTRACT_DATA, shouldContinue, {
      continue: NODES.VALIDATE_RESULT,
      error: END,
    })
    .addConditionalEdges(NODES.VALIDATE_RESULT, shouldCalculateConfidence, {
      confidence: NODES.CALCULATE_CONFIDENCE,
      end: END,
    })
    .addEdge(NODES.CALCULATE_CONFIDENCE, END);

  return workflow.compile();
};

/**
 * Converts workflow state to extraction result
 */
const stateToResult = <T = Record<string, unknown>>(
  state: ExtractionGraphState
): ExtractionResult<T> => {
  const processingTimeMs = Date.now() - state.startTime;

  const metadata: ExtractionMetadata = {
    pagesProcessed: state.pageCount || 1,
    processingTimeMs,
    modelUsed: state.options.model,
    tokensUsed: state.tokensUsed,
    documentFormat: state.documentFormat || 'image',
  };

  if (state.error) {
    return {
      data: {} as T,
      success: false,
      error: state.error.message,
      metadata,
    };
  }

  return {
    data: (state.extractedData || {}) as T,
    confidence: state.confidence,
    metadata,
    success: true,
  };
};

/**
 * Runs the extraction workflow
 */
export const runExtractionWorkflow = async <T = Record<string, unknown>>(
  document: DocumentInput,
  schema: ExtractionSchema,
  apiKey: string,
  options?: ExtractorOptions
): Promise<ExtractionResult<T>> => {
  const workflow = createExtractionWorkflow();

  const initialState = createInitialState(document, schema, apiKey, options);

  try {
    const finalState = await workflow.invoke(initialState);
    return stateToResult<T>(finalState);
  } catch (error) {
    // Handle unexpected errors
    const processingTimeMs = Date.now() - (initialState.startTime || Date.now());

    return {
      data: {} as T,
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred',
      metadata: {
        pagesProcessed: 0,
        processingTimeMs,
        modelUsed: options?.model || DEFAULT_EXTRACTOR_OPTIONS.model,
        documentFormat: 'image',
      },
    };
  }
};

/**
 * Extractor instance interface
 */
export interface Extractor {
  extract: <T = Record<string, unknown>>(
    document: DocumentInput,
    schema: ExtractionSchema,
    options?: ExtractorOptions
  ) => Promise<ExtractionResult<T>>;
  setOptions: (newOptions: Partial<ExtractorOptions>) => void;
}

/**
 * Creates a reusable extractor instance
 */
export const createExtractor = (
  apiKey: string,
  defaultOptions?: ExtractorOptions
): Extractor => {
  const workflow = createExtractionWorkflow();
  const mergedOptions = { ...DEFAULT_EXTRACTOR_OPTIONS, ...defaultOptions };

  return {
    /**
     * Extract data from a document
     */
    extract: async <T = Record<string, unknown>>(
      document: DocumentInput,
      schema: ExtractionSchema,
      options?: ExtractorOptions
    ): Promise<ExtractionResult<T>> => {
      const finalOptions = { ...mergedOptions, ...options };
      const initialState = createInitialState(document, schema, apiKey, finalOptions);

      try {
        const finalState = await workflow.invoke(initialState);
        return stateToResult<T>(finalState);
      } catch (error) {
        const processingTimeMs = Date.now() - (initialState.startTime || Date.now());

        return {
          data: {} as T,
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error occurred',
          metadata: {
            pagesProcessed: 0,
            processingTimeMs,
            modelUsed: finalOptions.model,
            documentFormat: 'image',
          },
        };
      }
    },

    /**
     * Update default options
     */
    setOptions: (newOptions: Partial<ExtractorOptions>): void => {
      Object.assign(mergedOptions, newOptions);
    },
  };
};
