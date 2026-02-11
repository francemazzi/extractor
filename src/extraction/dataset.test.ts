/**
 * Dataset ground-truth tests for document extraction
 * Tests each document in the dataset folder against expected extraction results.
 *
 * Run with: npm run test:integration
 */

import { describe, it, expect } from "vitest";
import * as fs from "fs/promises";
import * as path from "path";
import * as dotenv from "dotenv";
import { extractFromDocument, createListField } from "./index";
import type { ExtractionSchema } from "./types";

dotenv.config();

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const DATASET_PATH = path.join(__dirname, "../../dataset");

const describeWithApiKey = OPENAI_API_KEY ? describe : describe.skip;

// ─── Ground Truth ────────────────────────────────────────────────────────────

interface GroundTruthEntry {
  file: string;
  schema: ExtractionSchema;
  expected: Record<string, unknown>;
  /** Fields where we allow fuzzy matching (contains instead of exact) */
  fuzzyFields?: string[];
}

// Helper: build a schema field for a single value
const sf = (
  key: string,
  description: string,
  examples: string[] = [],
): ExtractionSchema[number] => ({
  key,
  name: key.charAt(0).toUpperCase() + key.slice(1).replace(/([A-Z])/g, " $1"),
  description,
  examples,
  type: "single",
});

// ─── Schemas & Expected Data ─────────────────────────────────────────────────

const waterAnalysisSchema: ExtractionSchema = [
  sf("reportNumber", "Il numero del rapporto di prova", ["25LA01896"]),
  sf("reportDate", "La data del rapporto di prova nel formato GG/MM/AAAA", [
    "23/06/2025",
  ]),
  sf(
    "clientName",
    "Il nome del committente/cliente destinatario del rapporto",
    ["AZIENDA AGRICOLA SACCO FLAVIO"],
  ),
  sf("sampleType", "La tipologia indicata dal committente per il campione", [
    "Acqua uso irriguo",
  ]),
  sf("sampleName", "La denominazione del campione analizzato", ["POZZO MOMO"]),
  sf(
    "sampleDate",
    "La data del prelievo del campione nel formato GG/MM/AAAA",
    ["30/05/2025"],
  ),
  sf("laboratory", "Il nome del laboratorio che ha eseguito le analisi", [
    "Protezione Ambientale S.r.l.",
  ]),
  createListField(
    "parameters",
    "Parametri analizzati",
    "Lista dei parametri analizzati con i risultati delle analisi",
    [
      {
        key: "name",
        description: "Il nome del parametro analizzato",
        examples: ["pH", "Conducibilità elettrica specifica"],
      },
      {
        key: "result",
        description:
          "Il risultato dell'analisi esattamente come riportato nel documento",
        examples: ["280", "< 1", "Assenza"],
      },
      {
        key: "unit",
        description:
          "L'unità di misura del parametro. Null se non specificata",
        examples: ["uS/cm", "mg/l", "UFC/100 ml"],
      },
    ],
  ),
];

const trainingCertificateSchema: ExtractionSchema = [
  sf(
    "participantName",
    "Il nome completo (nome e cognome) del partecipante al corso",
    ["SACCO FLAVIO", "SACCO DAVIDE"],
  ),
  sf(
    "courseName",
    "Il nome completo del corso di formazione frequentato",
    [
      "Aggiornamento formazione per datori di lavoro RSPP: RISCHIO BASSO",
      "ADDETTO ANTINCENDIO",
    ],
  ),
  sf(
    "courseDate",
    "La data del corso o la data di completamento nel formato GG/MM/AAAA",
    ["01/11/2024", "12/02/2025"],
  ),
  sf("duration", "La durata del corso in ore (solo il numero)", [
    "6",
    "2",
    "4",
  ]),
  sf("trainingEntity", "Il nome dell'ente di formazione che ha erogato il corso", [
    "ASSOCIAZIONE FORMATAmente",
    "Associazione FORMATAmente",
  ]),
];

const sprayerControlSchema: ExtractionSchema = [
  sf(
    "certificateNumber",
    "Il numero del certificato/attestato di controllo",
    ["C24/173/2023/40"],
  ),
  sf("ownerName", "Il nome del proprietario della macchina (denominazione azienda)", [
    "SACCO FLAVIO",
  ]),
  sf("ownerCUAA", "Il codice CUAA del proprietario", ["SCCFLV62R07F952X"]),
  sf("controlDate", "La data del controllo/rilievo nel formato GG/MM/AAAA", [
    "15/03/2023",
  ]),
  sf("controlResult", "L'esito del controllo", ["Esito positivo"]),
  sf("machineType", "La tipologia della macchina irroratrice", [
    "Atomizzatore",
  ]),
  sf("machineBrand", "La marca della macchina", ["FLORIDA"]),
  sf("machineModel", "Il modello della macchina", ["NAVA"]),
  sf("serialNumber", "Il numero di serie della macchina", ["1519"]),
  sf(
    "expiryDate",
    "La data di scadenza dell'attestato di funzionalità nel formato GG/MM/AAAA",
    ["15/03/2026"],
  ),
];

const wasteFormSchema: ExtractionSchema = [
  sf("formSerialNumber", "Il numero di serie del formulario XRIF", [
    "671172/21",
  ]),
  sf("formDate", "La data del formulario", ["12-11-24"]),
  sf(
    "producerName",
    "Il nome del produttore/detentore del rifiuto (sezione 1)",
    ["SACCO FLAVIO"],
  ),
  sf("producerFiscalCode", "Il codice fiscale del produttore/detentore", [
    "SCCFLV62R07F952X",
  ]),
  sf(
    "recipientName",
    "Il nome del destinatario del rifiuto (sezione 2)",
    ["INNOVA ECOSERVIZI SRL"],
  ),
  sf(
    "transporterName",
    "Il nome del trasportatore del rifiuto (sezione 3)",
    ["CASCINA PULITA S.R.L."],
  ),
  sf("wasteCode", "Il codice europeo del rifiuto (CER)", ["150110*"]),
  sf(
    "wasteDescription",
    "La descrizione del rifiuto (sezione 4 caratteristiche del rifiuto)",
    ["imballaggi contenenti residui di sostanze pericolose"],
  ),
  sf(
    "wasteDestination",
    "La destinazione del rifiuto: recupero o smaltimento con codice",
    ["recupero R12"],
  ),
  sf("quantity", "La quantità del rifiuto (solo il numero)", ["15"]),
  sf("driverName", "Il cognome e nome del conducente (sezione 10)", [
    "BAH MOHAMAD MOKTAR",
  ]),
  sf("vehiclePlate", "La targa dell'automezzo", ["DR062RF"]),
];

const pesticideLicenseSchema: ExtractionSchema = [
  sf("holderSurname", "Il cognome del titolare del patentino", ["SACCO"]),
  sf("holderName", "Il nome del titolare del patentino", ["DAVIDE"]),
  sf("fiscalCode", "Il codice fiscale del titolare", ["SCCDVD90D21B019L"]),
  sf("certificateType", "La tipologia del tesserino/certificato", [
    "Certificato abilitazione utilizzatore",
  ]),
  sf("authorizationNumber", "Il numero dell'autorizzazione", [
    "RP/2022/8841",
  ]),
  sf("issueDate", "La data di rilascio nel formato GG/MM/AAAA", [
    "21/03/2022",
  ]),
  sf("expiryDate", "La data di scadenza nel formato GG/MM/AAAA", [
    "20/03/2027",
  ]),
];

// ─── Ground Truth Map ────────────────────────────────────────────────────────

const groundTruth: GroundTruthEntry[] = [
  {
    file: "analisi acqua chimico.pdf",
    schema: waterAnalysisSchema,
    expected: {
      reportNumber: "25LA01896",
      reportDate: "23/06/2025",
      clientName: "AZIENDA AGRICOLA SACCO FLAVIO",
      sampleType: "Acqua uso irriguo",
      sampleName: "POZZO MOMO",
      sampleDate: "30/05/2025",
    },
    fuzzyFields: ["laboratory"],
  },
  {
    file: "analisi acqua micro.pdf",
    schema: waterAnalysisSchema,
    expected: {
      reportNumber: "25LA01897",
      reportDate: "05/06/2025",
      clientName: "AZIENDA AGRICOLA SACCO FLAVIO",
      sampleType: "Acqua uso irriguo",
      sampleName: "POZZO MOMO",
      sampleDate: "30/05/2025",
    },
    fuzzyFields: ["laboratory"],
  },
  {
    file: "attestato RSPP Sacco.pdf",
    schema: trainingCertificateSchema,
    expected: {
      participantName: "SACCO FLAVIO",
      courseDate: "01/11/2024",
      duration: "6",
    },
    fuzzyFields: ["courseName", "trainingEntity"],
  },
  {
    file: "attestato antincendio.pdf",
    schema: trainingCertificateSchema,
    expected: {
      participantName: "SACCO DAVIDE",
      courseDate: "12/02/2025",
      duration: "2",
    },
    fuzzyFields: ["courseName", "trainingEntity"],
  },
  {
    file: "attestato pronto soccorso.pdf",
    schema: trainingCertificateSchema,
    expected: {
      participantName: "SACCO FLAVIO",
      courseDate: "19/05/2023",
      duration: "4",
    },
    fuzzyFields: ["courseName", "trainingEntity"],
  },
  {
    file: "controllo funzionale atomizzatore.pdf",
    schema: sprayerControlSchema,
    expected: {
      certificateNumber: "C24/173/2023/40",
      ownerName: "SACCO FLAVIO",
      ownerCUAA: "SCCFLV62R07F952X",
      controlDate: "15/03/2023",
      controlResult: "Esito positivo",
      machineType: "Atomizzatore",
      machineBrand: "FLORIDA",
      machineModel: "NAVA",
      serialNumber: "1519",
      expiryDate: "15/03/2026",
    },
  },
  {
    file: "formulario smaltimento rifiuti.pdf",
    schema: wasteFormSchema,
    expected: {
      producerName: "SACCO FLAVIO",
      producerFiscalCode: "SCCFLV62R07F952X",
      recipientName: "INNOVA ECOSERVIZI SRL",
      wasteCode: "150110*",
      driverName: "BAH MOHAMAD MOKTAR",
      vehiclePlate: "DR062RF",
    },
    fuzzyFields: ["wasteDescription", "transporterName", "wasteDestination"],
  },
  {
    file: "patentino fitosanitario di chi fa trattamenti.png",
    schema: pesticideLicenseSchema,
    expected: {
      holderSurname: "SACCO",
      holderName: "DAVIDE",
      fiscalCode: "SCCDVD90D21B019L",
      authorizationNumber: "RP/2022/8841",
      issueDate: "21/03/2022",
      expiryDate: "20/03/2027",
    },
    fuzzyFields: ["certificateType"],
  },
];

// ─── Test Helpers ────────────────────────────────────────────────────────────

/**
 * Normalizes a string for comparison (lowercase, trim, collapse whitespace)
 */
const normalize = (s: string): string =>
  s.toLowerCase().replace(/\s+/g, " ").trim();

/**
 * Check if actual value contains the expected value (fuzzy match)
 */
const fuzzyMatch = (actual: string, expected: string): boolean =>
  normalize(actual).includes(normalize(expected));

// ─── Tests ───────────────────────────────────────────────────────────────────

describeWithApiKey(
  "Dataset Ground-Truth Tests",
  () => {
    const TIMEOUT = 180_000; // 3 minutes per test

    for (const entry of groundTruth) {
      describe(entry.file, () => {
        it(
          "should extract data matching ground truth",
          async () => {
            const filePath = path.join(DATASET_PATH, entry.file);

            const fileExists = await fs
              .access(filePath)
              .then(() => true)
              .catch(() => false);
            if (!fileExists) {
              console.log(`Skipping: ${entry.file} not found`);
              return;
            }

            const document = await fs.readFile(filePath);

            const result = await extractFromDocument({
              apiKey: OPENAI_API_KEY!,
              document,
              schema: entry.schema,
              options: {
                model: "gpt-4o",
                temperature: 0.1,
                includeConfidence: false,
              },
            });

            console.log(
              `\n── ${entry.file} ──\n`,
              JSON.stringify(result.data, null, 2),
            );

            // Must succeed
            expect(result.success).toBe(true);
            expect(result.data).toBeDefined();

            const data = result.data as Record<string, unknown>;

            // Validate each expected field
            for (const [key, expectedValue] of Object.entries(entry.expected)) {
              const actual = data[key];
              expect(actual, `Field "${key}" should be defined`).toBeDefined();
              expect(
                actual,
                `Field "${key}" should not be null`,
              ).not.toBeNull();

              if (
                entry.fuzzyFields?.includes(key) &&
                typeof actual === "string" &&
                typeof expectedValue === "string"
              ) {
                expect(
                  fuzzyMatch(actual, expectedValue),
                  `Field "${key}": expected "${actual}" to contain "${expectedValue}"`,
                ).toBe(true);
              } else if (typeof expectedValue === "string") {
                expect(
                  normalize(String(actual)),
                  `Field "${key}": expected "${expectedValue}", got "${actual}"`,
                ).toBe(normalize(expectedValue));
              }
            }

            console.log(
              `  Processing time: ${result.metadata.processingTimeMs}ms`,
            );
          },
          TIMEOUT,
        );
      });
    }
  },
);
