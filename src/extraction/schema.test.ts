/**
 * Tests for extraction schema validation and utilities
 */

import { describe, it, expect } from 'vitest';
import {
  validateSchema,
  generateJsonStructure,
  generateResultValidator,
  validateExtractedData,
  getAllFieldKeys,
  createSimpleSchema,
  createListField,
} from './schema';
import { ExtractionError } from './types';
import type { ExtractionSchema } from './types';

describe('validateSchema', () => {
  it('should validate a simple schema', () => {
    const schema: ExtractionSchema = [
      {
        key: 'name',
        name: 'Name',
        description: 'Full name',
        examples: ['John Doe'],
        type: 'single',
      },
    ];

    expect(() => validateSchema(schema)).not.toThrow();
    const result = validateSchema(schema);
    expect(result).toEqual(schema);
  });

  it('should validate a schema with list fields', () => {
    const schema: ExtractionSchema = [
      {
        key: 'items',
        name: 'Items',
        description: 'List of items',
        examples: [],
        type: 'list',
        itemSchema: [
          {
            key: 'name',
            name: 'Item Name',
            description: 'Name of item',
            examples: [],
            type: 'single',
          },
        ],
      },
    ];

    expect(() => validateSchema(schema)).not.toThrow();
  });

  it('should reject empty schema', () => {
    expect(() => validateSchema([])).toThrow(ExtractionError);
  });

  it('should reject schema with invalid key format', () => {
    const schema = [
      {
        key: '123invalid',
        name: 'Name',
        description: 'Description',
        examples: [],
        type: 'single' as const,
      },
    ];

    expect(() => validateSchema(schema)).toThrow(ExtractionError);
  });

  it('should reject list field without itemSchema', () => {
    const schema = [
      {
        key: 'items',
        name: 'Items',
        description: 'List of items',
        examples: [],
        type: 'list' as const,
      },
    ];

    expect(() => validateSchema(schema)).toThrow(ExtractionError);
  });

  it('should reject duplicate keys', () => {
    const schema: ExtractionSchema = [
      {
        key: 'name',
        name: 'Name',
        description: 'First name',
        examples: [],
        type: 'single',
      },
      {
        key: 'name',
        name: 'Name 2',
        description: 'Another name',
        examples: [],
        type: 'single',
      },
    ];

    expect(() => validateSchema(schema)).toThrow(ExtractionError);
  });
});

describe('generateJsonStructure', () => {
  it('should generate structure for single fields', () => {
    const schema: ExtractionSchema = [
      {
        key: 'name',
        name: 'Name',
        description: 'Full name',
        examples: [],
        type: 'single',
      },
      {
        key: 'email',
        name: 'Email',
        description: 'Email address',
        examples: [],
        type: 'single',
      },
    ];

    const result = generateJsonStructure(schema);
    expect(result).toEqual({
      name: 'string',
      email: 'string',
    });
  });

  it('should generate structure for list fields', () => {
    const schema: ExtractionSchema = [
      {
        key: 'products',
        name: 'Products',
        description: 'List of products',
        examples: [],
        type: 'list',
        itemSchema: [
          {
            key: 'name',
            name: 'Name',
            description: 'Product name',
            examples: [],
            type: 'single',
          },
          {
            key: 'price',
            name: 'Price',
            description: 'Product price',
            examples: [],
            type: 'single',
          },
        ],
      },
    ];

    const result = generateJsonStructure(schema);
    expect(result).toEqual({
      products: [{ name: 'string', price: 'string' }],
    });
  });
});

describe('generateResultValidator', () => {
  it('should create a validator for single fields', () => {
    const schema: ExtractionSchema = [
      {
        key: 'name',
        name: 'Name',
        description: 'Full name',
        examples: [],
        type: 'single',
      },
    ];

    const validator = generateResultValidator(schema);
    const result = validator.safeParse({ name: 'John Doe' });

    expect(result.success).toBe(true);
  });

  it('should create a validator for list fields', () => {
    const schema: ExtractionSchema = [
      {
        key: 'items',
        name: 'Items',
        description: 'List',
        examples: [],
        type: 'list',
        itemSchema: [
          {
            key: 'name',
            name: 'Name',
            description: 'Item name',
            examples: [],
            type: 'single',
          },
        ],
      },
    ];

    const validator = generateResultValidator(schema);
    const result = validator.safeParse({
      items: [{ name: 'Item 1' }, { name: 'Item 2' }],
    });

    expect(result.success).toBe(true);
  });

  it('should accept null values', () => {
    const schema: ExtractionSchema = [
      {
        key: 'name',
        name: 'Name',
        description: 'Full name',
        examples: [],
        type: 'single',
      },
    ];

    const validator = generateResultValidator(schema);
    const result = validator.safeParse({ name: null });

    expect(result.success).toBe(true);
  });
});

describe('validateExtractedData', () => {
  it('should validate correct data', () => {
    const schema: ExtractionSchema = [
      {
        key: 'name',
        name: 'Name',
        description: 'Full name',
        examples: [],
        type: 'single',
      },
    ];

    const data = { name: 'John Doe' };
    const result = validateExtractedData(data, schema);

    expect(result).toEqual(data);
  });

  it('should add default empty array for missing list fields', () => {
    const schema: ExtractionSchema = [
      {
        key: 'items',
        name: 'Items',
        description: 'List',
        examples: [],
        type: 'list',
        itemSchema: [
          {
            key: 'name',
            name: 'Name',
            description: 'Item name',
            examples: [],
            type: 'single',
          },
        ],
      },
    ];

    const data = {};
    const result = validateExtractedData(data, schema);

    expect(result).toEqual({ items: [] });
  });
});

describe('getAllFieldKeys', () => {
  it('should return all keys for flat schema', () => {
    const schema: ExtractionSchema = [
      {
        key: 'name',
        name: 'Name',
        description: 'Name',
        examples: [],
        type: 'single',
      },
      {
        key: 'email',
        name: 'Email',
        description: 'Email',
        examples: [],
        type: 'single',
      },
    ];

    const keys = getAllFieldKeys(schema);
    expect(keys).toEqual(['name', 'email']);
  });

  it('should return nested keys for list fields', () => {
    const schema: ExtractionSchema = [
      {
        key: 'items',
        name: 'Items',
        description: 'List',
        examples: [],
        type: 'list',
        itemSchema: [
          {
            key: 'name',
            name: 'Name',
            description: 'Name',
            examples: [],
            type: 'single',
          },
        ],
      },
    ];

    const keys = getAllFieldKeys(schema);
    expect(keys).toEqual(['items', 'items[].name']);
  });
});

describe('createSimpleSchema', () => {
  it('should create a schema from simple field definitions', () => {
    const schema = createSimpleSchema([
      { key: 'name', description: 'Full name' },
      { key: 'email' },
    ]);

    expect(schema).toHaveLength(2);
    expect(schema[0].key).toBe('name');
    expect(schema[0].name).toBe('Name');
    expect(schema[0].description).toBe('Full name');
    expect(schema[0].type).toBe('single');
    expect(schema[1].description).toBe('Extract email');
  });
});

describe('createListField', () => {
  it('should create a list field with item schema', () => {
    const field = createListField('products', 'Products', 'List of products', [
      { key: 'name' },
      { key: 'price', description: 'Product price' },
    ]);

    expect(field.key).toBe('products');
    expect(field.type).toBe('list');
    expect(field.itemSchema).toHaveLength(2);
    expect(field.itemSchema![0].key).toBe('name');
    expect(field.itemSchema![1].description).toBe('Product price');
  });
});
