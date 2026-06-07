import type { ProtocolDraft } from "./ai";

// Standardized starter protocols for the major life-science compliance frameworks.
// Each includes cross-cutting ALCOA+ data-integrity rules (appliesTo "*") so EVERY
// ingested action is evaluated — demonstrating good practice on any data source —
// plus framework-specific rules for lab record actions.

// Shared ALCOA+ data-integrity rules. These operate on fields present on every
// normalized action (externalUserId, occurredAt, type), so they apply universally.
const ALCOA_RULES: ProtocolDraft["rules"] = [
  {
    key: "ALCOA_ATTRIBUTABLE",
    description: "Every action is attributable to an identified actor (ALCOA+ Attributable).",
    mode: "DETERMINISTIC",
    severity: "HIGH",
    appliesTo: "*",
    conditions: [{ field: "externalUserId", operator: "exists" }],
  },
  {
    key: "ALCOA_CONTEMPORANEOUS",
    description: "Every action is recorded with a timestamp (ALCOA+ Contemporaneous).",
    mode: "DETERMINISTIC",
    severity: "MEDIUM",
    appliesTo: "*",
    conditions: [{ field: "occurredAt", operator: "exists" }],
  },
  {
    key: "ALCOA_TRACEABLE",
    description: "Every action carries an action type for traceability (ALCOA+ Original/Complete).",
    mode: "DETERMINISTIC",
    severity: "LOW",
    appliesTo: "*",
    conditions: [{ field: "type", operator: "exists" }],
  },
];

export const STANDARD_PROTOCOLS: ProtocolDraft[] = [
  {
    code: "CFR_PART_11",
    name: "21 CFR Part 11 — Electronic Records & Signatures (ALCOA+)",
    category: "FDA",
    description:
      "FDA requirements for trustworthy electronic records and signatures, underpinned by ALCOA+ data-integrity principles.",
    sourceUrl: "https://www.ecfr.gov/current/title-21/chapter-I/subchapter-A/part-11",
    reportingStandard:
      "A Part 11 report must evidence a secure, computer-generated, time-stamped audit trail (11.10(e)), that records are attributable and signatures carry meaning (11.50, 11.70), and that changes do not obscure prior entries. Cite 11.10(a)–(e), 11.50, 11.70.",
    rules: [
      ...ALCOA_RULES,
      {
        key: "SIGNATURE_PRESENT",
        description: "Signed records must actually be signed.",
        mode: "DETERMINISTIC",
        severity: "HIGH",
        appliesTo: "record.signed",
        conditions: [{ field: "metadata.signed", operator: "truthy" }],
      },
      {
        key: "SIGNATURE_MEANING",
        description: "Each signature must record its meaning (e.g. authorship, approval, review).",
        mode: "DETERMINISTIC",
        severity: "HIGH",
        appliesTo: "record.signed",
        conditions: [{ field: "metadata.signatureMeaning", operator: "exists" }],
      },
      {
        key: "EDIT_REASON",
        description: "Record edits must capture a reason (audit-trail integrity).",
        mode: "DETERMINISTIC",
        severity: "MEDIUM",
        appliesTo: "record.edited",
        conditions: [{ field: "metadata.changeReason", operator: "exists" }],
      },
      {
        key: "NO_HARD_DELETE",
        description: "Records should not be hard-deleted (must be retained/audit-trailed).",
        mode: "DETERMINISTIC",
        severity: "CRITICAL",
        appliesTo: "record.deleted",
        conditions: [{ field: "metadata.retained", operator: "truthy" }],
      },
    ],
  },
  {
    code: "ISO_17025",
    name: "ISO/IEC 17025 — Testing & Calibration Laboratory Competence",
    category: "Quality",
    description:
      "Control of records, traceability and change control for testing and calibration laboratories.",
    sourceUrl: "https://www.iso.org/standard/66912.html",
    reportingStandard:
      "An ISO/IEC 17025 report must demonstrate control of records (clause 8.4), that technical records are amendable only with traceable, justified changes (7.5), and results are attributable to an operator. Cite 7.5, 8.3, 8.4.",
    rules: [
      ...ALCOA_RULES,
      {
        key: "CHANGE_TRACEABLE",
        description: "Amendments to technical records must record who and why.",
        mode: "DETERMINISTIC",
        severity: "HIGH",
        appliesTo: "record.edited",
        conditions: [{ field: "metadata.changeReason", operator: "exists" }],
      },
      {
        key: "RESULT_REVIEWED",
        description: "Released results should be reviewed before issue (judgment).",
        mode: "LLM",
        severity: "MEDIUM",
        appliesTo: "record.signed",
        llmPrompt:
          "Does this action indicate the result/record was reviewed or approved by a competent person before release? Answer compliant only if there is evidence of review/approval.",
      },
    ],
  },
  {
    code: "ISO_15189",
    name: "ISO 15189 — Medical Laboratories Quality & Competence",
    category: "Clinical",
    description:
      "Quality and competence requirements for medical laboratories, including record integrity and traceability.",
    sourceUrl: "https://www.iso.org/standard/76677.html",
    reportingStandard:
      "An ISO 15189 report must show records are legible, retained, attributable and protected from unauthorised change (clause 8.4), and that examination records support traceability of results to personnel and samples. Cite 7.x examination records and 8.4 control of records.",
    rules: [
      ...ALCOA_RULES,
      {
        key: "SAMPLE_DISPOSAL_DOCUMENTED",
        description: "Sample disposal must document method and hazard handling.",
        mode: "DETERMINISTIC",
        severity: "HIGH",
        appliesTo: "sample.disposed",
        conditions: [
          { field: "metadata.disposalMethod", operator: "exists" },
          { field: "metadata.hazardClass", operator: "exists" },
        ],
      },
      {
        key: "EDIT_JUSTIFIED",
        description: "Amendments to examination records must be justified.",
        mode: "DETERMINISTIC",
        severity: "MEDIUM",
        appliesTo: "record.edited",
        conditions: [{ field: "metadata.changeReason", operator: "exists" }],
      },
    ],
  },
  {
    code: "EU_GMP_GLP",
    name: "EU GMP / GLP — Good Practice Data Integrity",
    category: "Quality",
    description:
      "Good Manufacturing/Laboratory Practice data-integrity and audit-trail expectations for regulated environments.",
    sourceUrl: "https://health.ec.europa.eu/medicinal-products/eudralex/eudralex-volume-4_en",
    reportingStandard:
      "A GxP report must evidence a complete, attributable, contemporaneous audit trail with no unexplained deletions or edits, and routine audit-trail review. Cite EU GMP Annex 11 (computerised systems) and Chapter 4 (documentation).",
    rules: [
      ...ALCOA_RULES,
      {
        key: "AUDIT_TRAIL_NO_UNEXPLAINED_DELETE",
        description: "Deletions must be explained and the data retained.",
        mode: "DETERMINISTIC",
        severity: "CRITICAL",
        appliesTo: "record.deleted",
        conditions: [{ field: "metadata.changeReason", operator: "exists" }],
      },
      {
        key: "TRAINING_CURRENT",
        description: "Actions should be performed by trained personnel (judgment).",
        mode: "LLM",
        severity: "MEDIUM",
        appliesTo: "training.completed",
        llmPrompt:
          "Does this action indicate the person completed the required training for the task they performed? Answer compliant only with clear evidence of completed/!current training.",
      },
    ],
  },
];
