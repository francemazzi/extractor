/**
 * Schema validation and utilities for extraction
 * @module extraction/schema
 */

import { z } from 'zod';
import type { ExtractionField, ExtractionSchema } from './types';
import { ExtractionError } from './types';

/**
 * Zod schema for a single extraction field
 */
const extractionFieldBaseSchema: z.ZodType<ExtractionField> = z.lazy(() =>
  z.object({
    key: z
      .string()
      .min(1, 'Field key is required')
      .regex(/^[a-zA-Z_][a-zA-Z0-9_]*$/, 'Key must be a valid identifier'),
    name: z.string().min(1, 'Field name is required'),
    description: z.string().min(1, 'Field description is required'),
    examples: z.array(z.string()),
    type: z.enum(['single', 'list']),
    itemSchema: z.array(extractionFieldBaseSchema).optional(),
  })
);

/**
 * Zod schema for the full extraction schema
 */
export const extractionSchemaValidator = z
  .array(extractionFieldBaseSchema)
  .min(1, 'Schema must have at least one field');

/**
 * Validates an extraction schema
 * @param schema - Schema to validate
 * @returns Validated schema
 * @throws ExtractionError if validation fails
 */
export const validateSchema = (schema: unknown): ExtractionSchema => {
  const result = extractionSchemaValidator.safeParse(schema);

  if (!result.success) {
    throw new ExtractionError(
      `Invalid extraction schema: ${result.error.message}`,
      'INVALID_SCHEMA',
      result.error.issues
    );
  }

  // Additional validation: list fields must have itemSchema
  validateListFields(result.data);

  // Validate unique keys
  validateUniqueKeys(result.data);

  return result.data;
};

/**
 * Validates that list fields have itemSchema defined
 */
const validateListFields = (fields: ExtractionField[]): void => {
  for (const field of fields) {
    if (field.type === 'list') {
      if (!field.itemSchema || field.itemSchema.length === 0) {
        throw new ExtractionError(
          `List field "${field.key}" must have itemSchema defined`,
          'INVALID_SCHEMA'
        );
      }
      // Recursively validate nested list fields
      validateListFields(field.itemSchema);
    }
  }
};

/**
 * Validates that all keys are unique within the schema
 */
const validateUniqueKeys = (
  fields: ExtractionField[],
  path: string[] = []
): void => {
  const keys = new Set<string>();

  for (const field of fields) {
    if (keys.has(field.key)) {
      const fullPath = [...path, field.key].join('.');
      throw new ExtractionError(
        `Duplicate key "${fullPath}" in schema`,
        'INVALID_SCHEMA'
      );
    }
    keys.add(field.key);

    if (field.itemSchema) {
      validateUniqueKeys(field.itemSchema, [...path, field.key]);
    }
  }
};

/**
 * Generates a JSON schema structure from extraction schema
 * Used for prompting LLM to return structured data
 */
export const generateJsonStructure = (
  schema: ExtractionSchema
): Record<string, unknown> => {
  const structure: Record<string, unknown> = {};

  for (const field of schema) {
    if (field.type === 'single') {
      structure[field.key] = 'string';
    } else if (field.type === 'list' && field.itemSchema) {
      structure[field.key] = [generateJsonStructure(field.itemSchema)];
    }
  }

  return structure;
};

/**
 * Generates a dynamic Zod schema for validating extraction results
 */
export const generateResultValidator = (
  schema: ExtractionSchema
): z.ZodObject<Record<string, z.ZodTypeAny>> => {
  const shape: Record<string, z.ZodTypeAny> = {};

  for (const field of schema) {
    if (field.type === 'single') {
      shape[field.key] = z.string().nullable().optional();
    } else if (field.type === 'list' && field.itemSchema) {
      const itemShape = generateResultValidator(field.itemSchema);
      shape[field.key] = z.array(itemShape).optional().default([]);
    }
  }

  return z.object(shape);
};

/**
 * Validates extracted data against the schema
 */
export const validateExtractedData = (
  data: unknown,
  schema: ExtractionSchema
): Record<string, unknown> => {
  const validator = generateResultValidator(schema);
  const result = validator.safeParse(data);

  if (!result.success) {
    throw new ExtractionError(
      `Extracted data validation failed: ${result.error.message}`,
      'VALIDATION_ERROR',
      result.error.issues
    );
  }

  return result.data;
};

/**
 * Flattens schema to get all field keys (including nested)
 */
export const getAllFieldKeys = (
  schema: ExtractionSchema,
  prefix: string = ''
): string[] => {
  const keys: string[] = [];

  for (const field of schema) {
    const fullKey = prefix ? `${prefix}.${field.key}` : field.key;
    keys.push(fullKey);

    if (field.itemSchema) {
      keys.push(...getAllFieldKeys(field.itemSchema, `${fullKey}[]`));
    }
  }

  return keys;
};

/**
 * Creates a simple extraction schema from a list of field names
 * Useful for quick prototyping
 */
export const createSimpleSchema = (
  fields: Array<{
    key: string;
    description?: string;
    examples?: string[];
  }>
): ExtractionSchema => {
  return fields.map((field) => ({
    key: field.key,
    name: field.key.charAt(0).toUpperCase() + field.key.slice(1),
    description: field.description || `Extract ${field.key}`,
    examples: field.examples || [],
    type: 'single' as const,
  }));
};

/**
 * Creates a list field schema
 */
export const createListField = (
  key: string,
  name: string,
  description: string,
  itemFields: Array<{
    key: string;
    description?: string;
    examples?: string[];
  }>
): ExtractionField => ({
  key,
  name,
  description,
  examples: [],
  type: 'list',
  itemSchema: createSimpleSchema(itemFields),
});
