/**
 * Integration tests for document extraction
 * These tests require a valid OPENAI_API_KEY in .env file
 *
 * Run with: npm test -- src/extraction/integration.test.ts
 */

import { describe, it, expect, beforeAll } from "vitest";
import * as fs from "fs/promises";
import * as path from "path";
import * as dotenv from "dotenv";
import {
  extractFromDocument,
  createSimpleSchema,
  createListField,
  createDocumentExtractor,
} from "./index";
import type { ExtractionSchema, ExtractionResult } from "./types";

// Load environment variables
dotenv.config();

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const DATASET_PATH = path.join(__dirname, "../../dataset");

// Skip all tests if no API key is available
const describeWithApiKey = OPENAI_API_KEY ? describe : describe.skip;

describeWithApiKey("Integration Tests - Document Extraction", () => {
  // Increase timeout for API calls
  const TIMEOUT = 120000; // 2 minutes

  describe("Invoice Extraction (Fattura)", () => {
    const invoicePath = path.join(
      DATASET_PATH,
      "Fattura 4-2026 - FRIGOIMPIANTI - S.R.L..pdf",
    );

    const invoiceSchema: ExtractionSchema = [
      {
        key: "invoiceNumber",
        name: "Numero Fattura",
        description: "Il numero identificativo della fattura",
        examples: ["4/2026", "FT-001"],
        type: "single",
      },
      {
        key: "invoiceDate",
        name: "Data Fattura",
        description: "La data di emissione della fattura",
        examples: ["03/02/2026", "15/01/2024"],
        type: "single",
      },
      {
        key: "supplierName",
        name: "Fornitore",
        description:
          "Nome o ragione sociale del fornitore che emette la fattura",
        examples: ["FRIGOIMPIANTI S.R.L.", "Acme Corp"],
        type: "single",
      },
      {
        key: "supplierVat",
        name: "Partita IVA Fornitore",
        description: "Partita IVA del fornitore",
        examples: ["IT12345678901"],
        type: "single",
      },
      {
        key: "customerName",
        name: "Cliente",
        description:
          "Nome o ragione sociale del cliente destinatario della fattura",
        examples: ["Mario Rossi", "ABC Srl"],
        type: "single",
      },
      {
        key: "items",
        name: "Righe Fattura",
        description: "Lista delle righe/prodotti/servizi fatturati",
        examples: [],
        type: "list",
        itemSchema: [
          {
            key: "description",
            name: "Descrizione",
            description: "Descrizione del prodotto o servizio",
            examples: ["Manutenzione impianto", "Riparazione"],
            type: "single",
          },
          {
            key: "quantity",
            name: "Quantità",
            description: "Quantità del prodotto/servizio",
            examples: ["1", "2.5"],
            type: "single",
          },
          {
            key: "unitPrice",
            name: "Prezzo Unitario",
            description: "Prezzo per unità (senza IVA)",
            examples: ["100.00", "50.00"],
            type: "single",
          },
          {
            key: "totalPrice",
            name: "Totale Riga",
            description: "Importo totale della riga",
            examples: ["100.00", "125.00"],
            type: "single",
          },
        ],
      },
      {
        key: "subtotal",
        name: "Imponibile",
        description: "Totale imponibile (senza IVA)",
        examples: ["1000.00", "500.00"],
        type: "single",
      },
      {
        key: "vatAmount",
        name: "IVA",
        description: "Importo IVA",
        examples: ["220.00", "110.00"],
        type: "single",
      },
      {
        key: "total",
        name: "Totale",
        description: "Totale fattura (inclusa IVA)",
        examples: ["1220.00", "610.00"],
        type: "single",
      },
    ];

    it(
      "should extract invoice data with line items",
      async () => {
        // Check if file exists
        const fileExists = await fs
          .access(invoicePath)
          .then(() => true)
          .catch(() => false);
        if (!fileExists) {
          console.log("Skipping test: invoice file not found");
          return;
        }

        const pdfBuffer = await fs.readFile(invoicePath);

        const result = await extractFromDocument({
          apiKey: OPENAI_API_KEY!,
          document: pdfBuffer,
          schema: invoiceSchema,
          options: {
            model: "gpt-4o",
            temperature: 0.1,
            includeConfidence: true,
          },
        });

        console.log(
          "Invoice extraction result:",
          JSON.stringify(result, null, 2),
        );

        // Basic assertions
        expect(result.success).toBe(true);
        expect(result.data).toBeDefined();
        expect(result.metadata.documentFormat).toBe("pdf");

        // Check that key fields were extracted
        const data = result.data as Record<string, unknown>;
        expect(data.invoiceNumber).toBeDefined();
        expect(data.invoiceDate).toBeDefined();
        expect(data.supplierName).toBeDefined();

        // Check items is an array
        expect(Array.isArray(data.items)).toBe(true);

        // Log confidence scores
        if (result.confidence) {
          console.log("Confidence scores:", result.confidence);
        }

        // Log metadata
        console.log("Processing time:", result.metadata.processingTimeMs, "ms");
        console.log("Tokens used:", result.metadata.tokensUsed);
      },
      TIMEOUT,
    );
  });

  describe("Shipping Label Extraction", () => {
    const labelPath = path.join(DATASET_PATH, "label_1357914.pdf");

    const labelSchema: ExtractionSchema = [
      {
        key: "trackingNumber",
        name: "Numero Tracking",
        description: "Il numero di tracking/spedizione",
        examples: ["1357914", "JD0123456789"],
        type: "single",
      },
      {
        key: "senderName",
        name: "Mittente",
        description: "Nome del mittente",
        examples: ["Mario Rossi", "Warehouse A"],
        type: "single",
      },
      {
        key: "senderAddress",
        name: "Indirizzo Mittente",
        description: "Indirizzo completo del mittente",
        examples: ["Via Roma 1, 00100 Roma"],
        type: "single",
      },
      {
        key: "recipientName",
        name: "Destinatario",
        description: "Nome del destinatario",
        examples: ["Luigi Bianchi", "Customer B"],
        type: "single",
      },
      {
        key: "recipientAddress",
        name: "Indirizzo Destinatario",
        description: "Indirizzo completo del destinatario",
        examples: ["Via Milano 2, 20100 Milano"],
        type: "single",
      },
      {
        key: "weight",
        name: "Peso",
        description: "Peso del pacco",
        examples: ["2.5 kg", "500g"],
        type: "single",
      },
      {
        key: "courier",
        name: "Corriere",
        description: "Nome del corriere/spedizioniere",
        examples: ["DHL", "UPS", "GLS", "BRT"],
        type: "single",
      },
    ];

    it(
      "should extract shipping label data",
      async () => {
        const fileExists = await fs
          .access(labelPath)
          .then(() => true)
          .catch(() => false);
        if (!fileExists) {
          console.log("Skipping test: label file not found");
          return;
        }

        const pdfBuffer = await fs.readFile(labelPath);

        const result = await extractFromDocument({
          apiKey: OPENAI_API_KEY!,
          document: pdfBuffer,
          schema: labelSchema,
          options: {
            model: "gpt-4o",
            temperature: 0.1,
            includeConfidence: true,
          },
        });

        console.log(
          "Label extraction result:",
          JSON.stringify(result, null, 2),
        );

        expect(result.success).toBe(true);
        expect(result.data).toBeDefined();

        const data = result.data as Record<string, unknown>;
        // At least some fields should be extracted
        const extractedFields = Object.values(data).filter(
          (v) => v !== null && v !== "",
        );
        expect(extractedFields.length).toBeGreaterThan(0);

        console.log("Processing time:", result.metadata.processingTimeMs, "ms");
      },
      TIMEOUT,
    );
  });

  describe("Generic Document Extraction", () => {
    const docPath = path.join(DATASET_PATH, "doc04968820260203093443.pdf");

    it(
      "should extract basic info from generic document",
      async () => {
        const fileExists = await fs
          .access(docPath)
          .then(() => true)
          .catch(() => false);
        if (!fileExists) {
          console.log("Skipping test: document file not found");
          return;
        }

        // Simple schema for any document
        const genericSchema = createSimpleSchema([
          {
            key: "documentType",
            description:
              "Tipo di documento (fattura, contratto, lettera, etc.)",
          },
          {
            key: "date",
            description: "Data del documento",
            examples: ["03/02/2026"],
          },
          { key: "title", description: "Titolo o oggetto del documento" },
          {
            key: "mainEntity",
            description:
              "Nome della persona o azienda principale nel documento",
          },
        ]);

        const pdfBuffer = await fs.readFile(docPath);

        const result = await extractFromDocument({
          apiKey: OPENAI_API_KEY!,
          document: pdfBuffer,
          schema: genericSchema,
          options: {
            model: "gpt-4o",
            temperature: 0.1,
            includeConfidence: false, // Skip confidence for speed
          },
        });

        console.log(
          "Generic document extraction result:",
          JSON.stringify(result, null, 2),
        );

        expect(result.success).toBe(true);
        expect(result.data).toBeDefined();

        console.log("Processing time:", result.metadata.processingTimeMs, "ms");
      },
      TIMEOUT,
    );
  });

  describe("Reusable Extractor", () => {
    it(
      "should work with createDocumentExtractor",
      async () => {
        const invoicePath = path.join(
          DATASET_PATH,
          "Fattura 4-2026 - FRIGOIMPIANTI - S.R.L..pdf",
        );

        const fileExists = await fs
          .access(invoicePath)
          .then(() => true)
          .catch(() => false);
        if (!fileExists) {
          console.log("Skipping test: invoice file not found");
          return;
        }

        // Create a reusable extractor
        const extractor = createDocumentExtractor(OPENAI_API_KEY!, {
          model: "gpt-4o",
          temperature: 0.1,
          includeConfidence: false,
        });

        const simpleSchema = createSimpleSchema([
          { key: "invoiceNumber", description: "Numero fattura" },
          { key: "total", description: "Totale fattura" },
        ]);

        const pdfBuffer = await fs.readFile(invoicePath);

        const result = await extractor.extract(pdfBuffer, simpleSchema);

        console.log(
          "Reusable extractor result:",
          JSON.stringify(result, null, 2),
        );

        expect(result.success).toBe(true);
        expect(result.data).toBeDefined();
      },
      TIMEOUT,
    );
  });
});

// Test to verify API key is loaded (always runs)
describe("Environment Setup", () => {
  it("should have OPENAI_API_KEY available or skip integration tests", () => {
    if (OPENAI_API_KEY) {
      expect(OPENAI_API_KEY).toMatch(/^sk-/);
      console.log("✓ OPENAI_API_KEY is configured");
    } else {
      console.log(
        "⚠ OPENAI_API_KEY not found - integration tests will be skipped",
      );
      console.log("  Add OPENAI_API_KEY to .env file to run integration tests");
    }
  });
});
