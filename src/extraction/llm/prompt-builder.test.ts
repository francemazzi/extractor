/**
 * Tests for prompt builder
 */

import { describe, it, expect } from 'vitest';
import {
  buildExtractionPrompt,
  buildMultiPagePrompt,
  buildConfidencePrompt,
  buildUserMessage,
  formatImageReferences,
  SYSTEM_PROMPT,
} from './prompt-builder';
import type { ExtractionSchema } from '../types';

describe('SYSTEM_PROMPT', () => {
  it('should contain extraction guidelines', () => {
    expect(SYSTEM_PROMPT).toContain('document data extraction');
    expect(SYSTEM_PROMPT).toContain('JSON');
  });
});

describe('buildExtractionPrompt', () => {
  it('should build prompt for single fields', () => {
    const schema: ExtractionSchema = [
      {
        key: 'name',
        name: 'Name',
        description: 'Full name of the person',
        examples: ['John Doe', 'Jane Smith'],
        type: 'single',
      },
    ];

    const prompt = buildExtractionPrompt(schema);

    expect(prompt).toContain('Name (name)');
    expect(prompt).toContain('Full name of the person');
    expect(prompt).toContain('John Doe, Jane Smith');
    expect(prompt).toContain('"name": "string"');
  });

  it('should build prompt for list fields', () => {
    const schema: ExtractionSchema = [
      {
        key: 'items',
        name: 'Items',
        description: 'List of purchased items',
        examples: [],
        type: 'list',
        itemSchema: [
          {
            key: 'product',
            name: 'Product',
            description: 'Product name',
            examples: ['Laptop'],
            type: 'single',
          },
          {
            key: 'price',
            name: 'Price',
            description: 'Unit price',
            examples: ['999.99'],
            type: 'single',
          },
        ],
      },
    ];

    const prompt = buildExtractionPrompt(schema);

    expect(prompt).toContain('EXTRACT AS LIST');
    expect(prompt).toContain('For each item');
    expect(prompt).toContain('Product (product)');
    expect(prompt).toContain('Price (price)');
    expect(prompt).toContain('"items"');
  });

  it('should include JSON structure in prompt', () => {
    const schema: ExtractionSchema = [
      {
        key: 'name',
        name: 'Name',
        description: 'Name',
        examples: [],
        type: 'single',
      },
      {
        key: 'age',
        name: 'Age',
        description: 'Age',
        examples: [],
        type: 'single',
      },
    ];

    const prompt = buildExtractionPrompt(schema);

    expect(prompt).toContain('JSON structure');
    expect(prompt).toContain('"name"');
    expect(prompt).toContain('"age"');
  });
});

describe('buildMultiPagePrompt', () => {
  it('should include page count', () => {
    const schema: ExtractionSchema = [
      {
        key: 'title',
        name: 'Title',
        description: 'Document title',
        examples: [],
        type: 'single',
      },
    ];

    const prompt = buildMultiPagePrompt(schema, 5);

    expect(prompt).toContain('5 pages');
    expect(prompt).toContain('all pages');
  });
});

describe('buildConfidencePrompt', () => {
  it('should include extracted data in prompt', () => {
    const schema: ExtractionSchema = [
      {
        key: 'name',
        name: 'Name',
        description: 'Name',
        examples: [],
        type: 'single',
      },
    ];

    const data = { name: 'John Doe' };
    const prompt = buildConfidencePrompt(schema, data);

    expect(prompt).toContain('John Doe');
    expect(prompt).toContain('confidence score');
    expect(prompt).toContain('0.0 to 1.0');
    expect(prompt).toContain('name');
  });
});

describe('formatImageReferences', () => {
  it('should format single image reference', () => {
    const result = formatImageReferences(1);
    expect(result).toContain('document image');
    expect(result).not.toContain('images');
  });

  it('should format multiple image references', () => {
    const result = formatImageReferences(3);
    expect(result).toContain('3');
    expect(result).toContain('images');
  });
});

describe('buildUserMessage', () => {
  it('should combine image references with extraction prompt', () => {
    const schema: ExtractionSchema = [
      {
        key: 'title',
        name: 'Title',
        description: 'Title',
        examples: [],
        type: 'single',
      },
    ];

    const message = buildUserMessage(schema, 2);

    expect(message).toContain('2');
    expect(message).toContain('Title');
  });

  it('should include additional context if provided', () => {
    const schema: ExtractionSchema = [
      {
        key: 'title',
        name: 'Title',
        description: 'Title',
        examples: [],
        type: 'single',
      },
    ];

    const message = buildUserMessage(schema, 1, 'This is an invoice');

    expect(message).toContain('Additional context');
    expect(message).toContain('This is an invoice');
  });
});
