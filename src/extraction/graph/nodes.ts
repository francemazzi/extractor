/**
 * LangGraph nodes for extraction workflow
 * @module extraction/graph/nodes
 */

import type { ExtractionGraphState } from './state';
import { processDocument } from '../document/pdf-processor';
import { extractWithVision, extractFromText, getConfidenceScores } from '../llm/openai-extractor';
import { validateSchema, validateExtractedData } from '../schema';
import { ExtractionError } from '../types';

/**
 * Node: Validate input schema and document
 */
export const validateInputNode = async (
  state: ExtractionGraphState
): Promise<Partial<ExtractionGraphState>> => {
  try {
    // Validate schema
    validateSchema(state.schema);

    // Validate document exists
    if (!state.document) {
      throw new ExtractionError('Document is required', 'INVALID_DOCUMENT');
    }

    // Validate API key
    if (!state.apiKey) {
      throw new ExtractionError('API key is required', 'API_ERROR');
    }

    return {};
  } catch (error) {
    if (error instanceof ExtractionError) {
      return { error };
    }
    return {
      error: new ExtractionError(
        `Validation failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        'INVALID_SCHEMA',
        error
      ),
    };
  }
};

/**
 * Node: Process document (PDF or image)
 */
export const processDocumentNode = async (
  state: ExtractionGraphState
): Promise<Partial<ExtractionGraphState>> => {
  // Skip if already has error
  if (state.error) {
    return {};
  }

  try {
    const result = await processDocument(state.document, {
      maxImageDimension: state.options.maxImageDimension,
      imageQuality: state.options.imageQuality,
    });

    return {
      documentFormat: result.format,
      images: result.images,
      documentText: result.text,
      pageCount: result.pageCount,
    };
  } catch (error) {
    if (error instanceof ExtractionError) {
      return { error };
    }
    return {
      error: new ExtractionError(
        `Document processing failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        'INVALID_DOCUMENT',
        error
      ),
    };
  }
};

/**
 * Node: Extract data using LLM
 */
export const extractDataNode = async (
  state: ExtractionGraphState
): Promise<Partial<ExtractionGraphState>> => {
  // Skip if already has error
  if (state.error) {
    return {};
  }

  try {
    let response;

    // If we have images, use Vision API
    if (state.images.length > 0) {
      response = await extractWithVision(
        state.apiKey,
        state.schema,
        state.images,
        state.options
      );
    }
    // If we only have text (PDF without image conversion), use text extraction
    else if (state.documentText) {
      response = await extractFromText(
        state.apiKey,
        state.schema,
        state.documentText,
        state.options
      );
    }
    // No valid content to extract from
    else {
      throw new ExtractionError(
        'No valid content to extract from document',
        'INVALID_DOCUMENT'
      );
    }

    return {
      rawResponse: response.rawResponse,
      extractedData: response.data,
      tokensUsed: response.tokenUsage,
    };
  } catch (error) {
    if (error instanceof ExtractionError) {
      return { error };
    }
    return {
      error: new ExtractionError(
        `Extraction failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        'API_ERROR',
        error
      ),
    };
  }
};

/**
 * Node: Validate and structure extracted data
 */
export const validateResultNode = async (
  state: ExtractionGraphState
): Promise<Partial<ExtractionGraphState>> => {
  // Skip if already has error
  if (state.error) {
    return {};
  }

  if (!state.extractedData) {
    return {
      error: new ExtractionError('No data was extracted', 'PARSING_ERROR'),
    };
  }

  try {
    const validatedData = validateExtractedData(state.extractedData, state.schema);
    return {
      extractedData: validatedData,
    };
  } catch (error) {
    if (error instanceof ExtractionError) {
      return { error };
    }
    return {
      error: new ExtractionError(
        `Validation failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        'VALIDATION_ERROR',
        error
      ),
    };
  }
};

/**
 * Node: Calculate confidence scores (optional)
 */
export const calculateConfidenceNode = async (
  state: ExtractionGraphState
): Promise<Partial<ExtractionGraphState>> => {
  // Skip if already has error or confidence not requested
  if (state.error || !state.options.includeConfidence) {
    return {};
  }

  if (!state.extractedData || state.images.length === 0) {
    // Can't calculate confidence without data or images
    return {
      confidence: {
        overall: 0.5,
        fields: {},
      },
    };
  }

  try {
    const confidence = await getConfidenceScores(
      state.apiKey,
      state.schema,
      state.extractedData,
      state.images,
      state.options
    );

    return { confidence };
  } catch {
    // If confidence calculation fails, return default
    return {
      confidence: {
        overall: 0.5,
        fields: {},
      },
    };
  }
};

/**
 * Conditional edge: Check if should continue or end due to error
 */
export const shouldContinue = (state: ExtractionGraphState): string => {
  if (state.error) {
    return 'error';
  }
  return 'continue';
};

/**
 * Conditional edge: Check if should calculate confidence
 */
export const shouldCalculateConfidence = (state: ExtractionGraphState): string => {
  if (state.error) {
    return 'end';
  }
  if (state.options.includeConfidence) {
    return 'confidence';
  }
  return 'end';
};
