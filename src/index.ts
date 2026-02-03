/**
 * @frasma-studio/extractor
 * A functional utility library for data extraction with AI-powered document processing
 */

// Core functional utilities
export * from './core/pipe';
export * from './core/compose';
export * from './core/curry';

// Array utilities
export * from './array/map';
export * from './array/filter';
export * from './array/reduce';
export * from './array/flatMap';

// Object utilities
export * from './object/pick';
export * from './object/omit';
export * from './object/merge';

// Base types
export * from './types';

// Document extraction module (LangChain + LangGraph + OpenAI Vision)
export * from './extraction';
