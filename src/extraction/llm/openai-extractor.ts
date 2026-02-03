/**
 * OpenAI Vision API integration for document extraction
 * @module extraction/llm/openai-extractor
 */

import { ChatOpenAI } from '@langchain/openai';
import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import type {
  ProcessedImage,
  ExtractionSchema,
  ExtractorOptions,
  ConfidenceInfo,
} from '../types';
import { ExtractionError, DEFAULT_EXTRACTOR_OPTIONS } from '../types';
import {
  SYSTEM_PROMPT,
  buildUserMessage,
  buildConfidencePrompt,
} from './prompt-builder';

/**
 * Response from OpenAI extraction
 */
export interface OpenAIExtractionResponse {
  /** Extracted data as parsed JSON */
  data: Record<string, unknown>;
  /** Raw response text */
  rawResponse: string;
  /** Token usage information */
  tokenUsage?: {
    prompt: number;
    completion: number;
    total: number;
  };
}

/**
 * Creates an OpenAI chat model instance
 */
export const createOpenAIModel = (
  apiKey: string,
  options: ExtractorOptions = {}
): ChatOpenAI => {
  const model = options.model || DEFAULT_EXTRACTOR_OPTIONS.model;
  const temperature = options.temperature ?? DEFAULT_EXTRACTOR_OPTIONS.temperature;
  const maxTokens = options.maxTokens || DEFAULT_EXTRACTOR_OPTIONS.maxTokens;

  return new ChatOpenAI({
    openAIApiKey: apiKey,
    modelName: model,
    temperature,
    maxTokens,
  });
};

/**
 * Builds the message content for Vision API with images
 */
const buildVisionMessageContent = (
  textContent: string,
  images: ProcessedImage[]
): Array<{ type: string; text?: string; image_url?: { url: string; detail?: string } }> => {
  const content: Array<{
    type: string;
    text?: string;
    image_url?: { url: string; detail?: string };
  }> = [];

  // Add text content first
  content.push({
    type: 'text',
    text: textContent,
  });

  // Add images
  for (const image of images) {
    content.push({
      type: 'image_url',
      image_url: {
        url: `data:${image.mimeType};base64,${image.base64}`,
        detail: 'high',
      },
    });
  }

  return content;
};

/**
 * Parses JSON from LLM response, handling markdown code blocks
 */
export const parseJsonResponse = (response: string): Record<string, unknown> => {
  let cleanedResponse = response.trim();

  // Remove markdown code blocks if present
  if (cleanedResponse.startsWith('```json')) {
    cleanedResponse = cleanedResponse.slice(7);
  } else if (cleanedResponse.startsWith('```')) {
    cleanedResponse = cleanedResponse.slice(3);
  }

  if (cleanedResponse.endsWith('```')) {
    cleanedResponse = cleanedResponse.slice(0, -3);
  }

  cleanedResponse = cleanedResponse.trim();

  try {
    return JSON.parse(cleanedResponse);
  } catch {
    throw new ExtractionError(
      'Failed to parse LLM response as JSON',
      'PARSING_ERROR',
      { rawResponse: response }
    );
  }
};

/**
 * Extracts data from images using OpenAI Vision API
 */
export const extractWithVision = async (
  apiKey: string,
  schema: ExtractionSchema,
  images: ProcessedImage[],
  options: ExtractorOptions = {}
): Promise<OpenAIExtractionResponse> => {
  const maxRetries = options.maxRetries || DEFAULT_EXTRACTOR_OPTIONS.maxRetries;

  const model = createOpenAIModel(apiKey, options);

  const userMessageText = buildUserMessage(schema, images.length);
  const messageContent = buildVisionMessageContent(userMessageText, images);

  const messages = [
    new SystemMessage(SYSTEM_PROMPT),
    new HumanMessage({ content: messageContent }),
  ];

  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const response = await model.invoke(messages);

      const rawResponse =
        typeof response.content === 'string'
          ? response.content
          : JSON.stringify(response.content);

      const data = parseJsonResponse(rawResponse);

      // Extract token usage if available
      const tokenUsage = response.usage_metadata
        ? {
            prompt: response.usage_metadata.input_tokens,
            completion: response.usage_metadata.output_tokens,
            total: response.usage_metadata.total_tokens,
          }
        : undefined;

      return {
        data,
        rawResponse,
        tokenUsage,
      };
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));

      // Check for rate limit errors
      if (
        lastError.message.includes('rate_limit') ||
        lastError.message.includes('429')
      ) {
        if (attempt < maxRetries) {
          // Exponential backoff
          const waitTime = Math.pow(2, attempt) * 1000;
          await new Promise((resolve) => setTimeout(resolve, waitTime));
          continue;
        }
        throw new ExtractionError(
          'Rate limit exceeded after retries',
          'RATE_LIMIT',
          lastError
        );
      }

      // Check for timeout errors
      if (
        lastError.message.includes('timeout') ||
        lastError.message.includes('ETIMEDOUT')
      ) {
        if (attempt < maxRetries) {
          continue;
        }
        throw new ExtractionError('Request timed out after retries', 'TIMEOUT', lastError);
      }

      // For parsing errors, retry with different approach
      if (lastError instanceof ExtractionError && lastError.type === 'PARSING_ERROR') {
        if (attempt < maxRetries) {
          continue;
        }
      }

      // Other errors - don't retry
      throw new ExtractionError(
        `OpenAI API error: ${lastError.message}`,
        'API_ERROR',
        lastError
      );
    }
  }

  throw new ExtractionError(
    `Extraction failed after ${maxRetries} attempts: ${lastError?.message}`,
    'API_ERROR',
    lastError
  );
};

/**
 * Extracts data from text using OpenAI (non-vision)
 */
export const extractFromText = async (
  apiKey: string,
  schema: ExtractionSchema,
  documentText: string,
  options: ExtractorOptions = {}
): Promise<OpenAIExtractionResponse> => {
  const maxRetries = options.maxRetries || DEFAULT_EXTRACTOR_OPTIONS.maxRetries;

  // Use a non-vision model for text extraction (cheaper)
  const textModel = options.model?.includes('vision')
    ? 'gpt-4o-mini'
    : options.model || 'gpt-4o-mini';

  const model = createOpenAIModel(apiKey, { ...options, model: textModel });

  const userMessage = buildUserMessage(schema, 0) + '\n\nDocument text:\n' + documentText;

  const messages = [
    new SystemMessage(SYSTEM_PROMPT),
    new HumanMessage(userMessage),
  ];

  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const response = await model.invoke(messages);

      const rawResponse =
        typeof response.content === 'string'
          ? response.content
          : JSON.stringify(response.content);

      const data = parseJsonResponse(rawResponse);

      const tokenUsage = response.usage_metadata
        ? {
            prompt: response.usage_metadata.input_tokens,
            completion: response.usage_metadata.output_tokens,
            total: response.usage_metadata.total_tokens,
          }
        : undefined;

      return {
        data,
        rawResponse,
        tokenUsage,
      };
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));

      if (attempt < maxRetries) {
        const waitTime = Math.pow(2, attempt) * 500;
        await new Promise((resolve) => setTimeout(resolve, waitTime));
        continue;
      }
    }
  }

  throw new ExtractionError(
    `Text extraction failed: ${lastError?.message}`,
    'API_ERROR',
    lastError
  );
};

/**
 * Gets confidence scores for extracted data
 */
export const getConfidenceScores = async (
  apiKey: string,
  schema: ExtractionSchema,
  extractedData: Record<string, unknown>,
  images: ProcessedImage[],
  options: ExtractorOptions = {}
): Promise<ConfidenceInfo> => {
  const model = createOpenAIModel(apiKey, { ...options, temperature: 0 });

  const confidencePrompt = buildConfidencePrompt(schema, extractedData);
  const messageContent = buildVisionMessageContent(confidencePrompt, images);

  const messages = [
    new SystemMessage(
      'You are a confidence scoring assistant. Analyze the document and extracted data to provide accuracy scores.'
    ),
    new HumanMessage({ content: messageContent }),
  ];

  try {
    const response = await model.invoke(messages);

    const rawResponse =
      typeof response.content === 'string'
        ? response.content
        : JSON.stringify(response.content);

    const confidenceData = parseJsonResponse(rawResponse);

    return {
      overall:
        typeof confidenceData.overall === 'number' ? confidenceData.overall : 0.5,
      fields:
        typeof confidenceData.fields === 'object' && confidenceData.fields !== null
          ? (confidenceData.fields as Record<string, number>)
          : {},
    };
  } catch {
    // If confidence scoring fails, return default values
    const defaultFieldConfidence: Record<string, number> = {};
    for (const field of schema) {
      defaultFieldConfidence[field.key] = 0.5;
    }

    return {
      overall: 0.5,
      fields: defaultFieldConfidence,
    };
  }
};
