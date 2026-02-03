/**
 * Dynamic prompt builder for extraction
 * @module extraction/llm/prompt-builder
 */

import type { ExtractionField, ExtractionSchema } from '../types';
import { generateJsonStructure } from '../schema';

/**
 * System prompt for document extraction
 */
export const SYSTEM_PROMPT = `You are an expert document data extraction assistant. Your task is to carefully analyze documents and extract specific information according to the provided schema.

Guidelines:
- Extract only the information explicitly requested
- Be precise and accurate in your extractions
- If a field cannot be found in the document, return null for that field
- For list fields, extract all matching items found in the document
- Maintain the exact format specified for each field
- Return the data as valid JSON only, with no additional text or explanation
- If you're uncertain about a value, still provide your best extraction but note it may be approximate`;

/**
 * Builds the field description for a single field
 */
const buildFieldDescription = (
  field: ExtractionField,
  index: number,
  indent: string = ''
): string => {
  const parts: string[] = [];
  
  const fieldHeader = `${indent}${index + 1}. ${field.name} (${field.key}): ${field.description}`;
  parts.push(fieldHeader);

  if (field.examples.length > 0) {
    parts.push(`${indent}   Examples: ${field.examples.join(', ')}`);
  }

  if (field.type === 'list' && field.itemSchema) {
    parts.push(`${indent}   [EXTRACT AS LIST - find all matching items]`);
    parts.push(`${indent}   For each item, extract:`);
    
    field.itemSchema.forEach((subField) => {
      parts.push(`${indent}   - ${subField.name} (${subField.key}): ${subField.description}`);
      if (subField.examples.length > 0) {
        parts.push(`${indent}     Examples: ${subField.examples.join(', ')}`);
      }
    });
  }

  return parts.join('\n');
};

/**
 * Builds the extraction prompt from a schema
 */
export const buildExtractionPrompt = (schema: ExtractionSchema): string => {
  const fieldDescriptions = schema
    .map((field, index) => buildFieldDescription(field, index))
    .join('\n\n');

  const jsonStructure = JSON.stringify(generateJsonStructure(schema), null, 2);

  return `Extract the following information from the document:

${fieldDescriptions}

Return the data in this exact JSON structure:
${jsonStructure}

Important:
- Return ONLY valid JSON, no additional text
- Use null for fields that cannot be found
- For list fields, return an empty array [] if no items are found
- Ensure all string values are properly escaped`;
};

/**
 * Builds a prompt for multi-page documents
 */
export const buildMultiPagePrompt = (
  schema: ExtractionSchema,
  pageCount: number
): string => {
  const basePrompt = buildExtractionPrompt(schema);

  return `${basePrompt}

Note: This document has ${pageCount} pages. Analyze all pages and combine the extracted information into a single response. For list fields, include items found across all pages.`;
};

/**
 * Builds a prompt for text-based extraction (non-vision)
 */
export const buildTextExtractionPrompt = (
  schema: ExtractionSchema,
  documentText: string
): string => {
  const basePrompt = buildExtractionPrompt(schema);

  return `${basePrompt}

Document content:
---
${documentText}
---`;
};

/**
 * Builds a prompt for confidence scoring
 */
export const buildConfidencePrompt = (
  schema: ExtractionSchema,
  extractedData: Record<string, unknown>
): string => {
  const fieldKeys = schema.map((f) => f.key).join(', ');

  return `Based on the document and the extracted data, provide a confidence score (0.0 to 1.0) for each field.

Extracted data:
${JSON.stringify(extractedData, null, 2)}

Fields to score: ${fieldKeys}

Return a JSON object with the following structure:
{
  "overall": <number 0.0-1.0>,
  "fields": {
    "<field_key>": <number 0.0-1.0>,
    ...
  }
}

Scoring guidelines:
- 1.0: Value is clearly visible and unambiguous
- 0.8-0.9: Value is visible but partially obscured or slightly unclear
- 0.6-0.7: Value is inferred from context or partially visible
- 0.4-0.5: Value is a best guess based on limited information
- 0.0-0.3: Value could not be found or is highly uncertain

Return ONLY the JSON object, no additional text.`;
};

/**
 * Formats a list of images for the prompt (placeholder references)
 */
export const formatImageReferences = (imageCount: number): string => {
  if (imageCount === 1) {
    return 'Analyze the attached document image.';
  }

  return `Analyze all ${imageCount} attached document images (pages 1 through ${imageCount}).`;
};

/**
 * Builds the complete user message for Vision API
 */
export const buildUserMessage = (
  schema: ExtractionSchema,
  imageCount: number,
  additionalContext?: string
): string => {
  const imageRef = formatImageReferences(imageCount);
  const extractionPrompt = imageCount > 1
    ? buildMultiPagePrompt(schema, imageCount)
    : buildExtractionPrompt(schema);

  const parts = [imageRef, '', extractionPrompt];

  if (additionalContext) {
    parts.push('', 'Additional context:', additionalContext);
  }

  return parts.join('\n');
};
