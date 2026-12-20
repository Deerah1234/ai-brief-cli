# Architecture & Engineering Notes: `ai-brief-cli`

## Overview

`ai-brief-cli` is a TypeScript command-line application that turns an unstructured client request into a **schema-validated JSON project brief**. It extracts requested deliverables, timeline signals, missing information, clarifying questions, and a scope/timeline risk category.

The output is a **starting point for human review**, not a finalized scope of work or a price quote.

## Problem being solved

Freelancers, designers, and small agencies receive project inquiries as informal messages, emails, or transcripts. These requests may mix concrete requirements with vague deadlines and unanswered questions. Manually translating them into a consistent brief is repetitive, while free-form AI summaries are harder to reuse in other tools.

This project aims to make that first-pass analysis **consistent, portable, and explicit about uncertainty**. A stable JSON shape helps with downstream workflows; missing-information fields encourage follow-up rather than invented commitments.

## Current capabilities

- **Schema-first output:** `ProjectBriefSchema` in `schema.ts` defines runtime validation rules; `z.infer` derives the corresponding `ProjectBrief` TypeScript type.
- **AI generation:** Vercel AI SDK's `generateText` and `Output.object` use a Zod schema with the Google provider (`@ai-sdk/google`).
- **File-based CLI:** Reads a UTF-8 brief from a specified file or `sample-brief.txt` by default.
- **Configurable saving:** Prints formatted JSON and writes it to `generated-brief.json` or a path supplied with `--output`.
- **Argument validation:** Accepts input and `--output` in either order, and rejects unsupported or incomplete options.
- **Error handling:** Reports credential, input, generation, and file-writing failures, with a nonzero process exit status.

**Status:** These describe the completed local CLI refactor. Ensure the corresponding source and npm scripts have been pushed before publishing this document.

## Structure and responsibilities

| File | Responsibility |
| --- | --- |
| `index.ts` | Parse arguments, orchestrate operations, handle errors and exit status |
| `schema.ts` | Define and validate the project-brief structure |
| `package.json` | Define npm scripts, dependencies, and ESM package behavior |
| `tsconfig.json` | Configure TypeScript checking and module resolution |
| `sample-brief.txt` | Provide a sample input for local use |
| `.env` (local only) | Supply the Google API key through an environment variable |
| `.gitignore` | Keep local secrets and generated artifacts out of version control |

The project deliberately keeps its small number of source modules at the repository root. Introducing `src/` and more modules would be reasonable once the codebase grows.

## Processing flow

1. **Parse:** `parseCliOptions()` reads user arguments and chooses input/output paths.
2. **Configure:** `main()` verifies that `GOOGLE_GENERATIVE_AI_API_KEY` is present and nonblank.
3. **Read:** `readBriefFromFile()` loads and trims the text; empty or inaccessible inputs are rejected.
4. **Generate:** `generateProjectBrief()` calls the configured Gemini model through the AI SDK and requests an object matching `ProjectBriefSchema`.
5. **Save:** `saveBriefToFile()` formats the object as JSON and writes the output file.
6. **Report:** On success, the program prints JSON to **stdout**, sends the save confirmation to **stderr**, and exits with status `0`. Controlled failures report an error to stderr and exit with status `1`.

The `main(): Promise<number>` function owns orchestration, while helpers focus on individual operations. `process.exitCode = await main()` applies the returned status without forcing immediate process termination.

## Output contract

The Zod schema defines six fields:

| Field | Type | Purpose |
| --- | --- | --- |
| `projectTitle` | `string` | Concise project name |
| `deliverables` | `string[]` | Requested outputs |
| `timelineSignal` | `string` | Deadline or urgency mentioned |
| `missingCriticalInfo` | `string[]` | Important details that were not supplied |
| `clarifyingQuestions` | `string[]` | Follow-up questions for the client |
| `riskLevel` | `low`, `medium`, or `high` | Scope/timeline risk classification |

Using Zod as both a runtime schema and the basis for `ProjectBrief` avoids separately maintaining two definitions of the output shape.

**Boundary:** Validation means the generated object has the expected fields and types. It does **not** prove that the model interpreted the client correctly, that a risk rating is justified, or that every deliverable was actually requested. The current schema also permits empty strings and arrays in several fields.

## Design decisions and trade-offs

### 1. One small CLI, not a framework

`index.ts` contains straightforward helper functions rather than a service hierarchy. This keeps the first repository approachable. The trade-off is that testing and reuse would be easier with a separate pure-core module if the project grows.

### 2. TypeScript, ESM, and `tsx`

`"type": "module"` defines ESM behavior for the Node.js package, while `tsx` runs TypeScript during development. `tsc --noEmit` provides a separate type-checking step. This favors a simple local workflow instead of a compiled distributable.

### 3. Schema-guided AI output, not prompt-only JSON

`Output.object({ schema: ProjectBriefSchema })` provides structural constraints and validation rather than trusting an instruction such as "respond in JSON". The trade-off is a fixed contract: changes to required fields need to be made deliberately, and schema validity is not factual accuracy.

### 4. Fail visibly rather than silently recover

The CLI stops on missing credentials, unreadable or empty inputs, generation failures, and write failures. Distinct error messages make failures diagnosable. There are no automatic retries or model fallbacks in this version.

### 5. Keep machine-readable output clean

JSON is written to stdout; status and errors are written to stderr. This separation makes it easier for shell scripts to consume the JSON. The return status communicates success or failure to calling processes.

### 6. Synchronous file operations

`readFileSync()` and `writeFileSync()` are easy to reason about for a single-input CLI. They block while reading/writing, which would be a consideration for batch or high-throughput use.

## Known limitations and safeguards

- **Human verification required:** AI-generated claims, missing-information lists, and risk labels need review before they influence client commitments.
- **Privacy:** Input text is sent to an external AI API. Do not process confidential client material without appropriate permission and handling practices.
- **Secrets:** `.env` must remain untracked; never place a real API key in examples or commits.
- **File overwrite:** Saving to an existing output path replaces the file; missing output directories are not created automatically.
- **Model availability:** The code currently specifies `gemini-3.5-flash-lite`. Actual support and access must be verified against the configured Google account/API.
- **Testing:** A dedicated automated test suite and CI workflow have not yet been added.

## Future roadmap (not implemented)

### Quality and developer experience

- Add fixture-based tests for the parser, file I/O errors, empty input, and successful serialization.
- Add `--help`, clearer invalid-path diagnostics, and optional overwrite protection.
- Add explicit input-size limits and improve handling of malformed/ambiguous briefs.

### Input and output flexibility

- Accept text from stdin and optionally process multiple input files.
- Export Markdown or proposal-ready documents in addition to JSON.
- Support output directories or predictable output naming for batch use.

### Reliability and reuse

- Evaluate bounded retries, configurable model selection, and usage/latency diagnostics.
- Introduce a reusable generation core if a future UI or API requires the same behavior.
- Document provider-specific privacy, cost, and rate-limit considerations.

## How to run

```powershell
npm install
npm run typecheck
npm run start
npm run start -- sample-brief.txt --output client-brief.json
npm run start -- --output client-brief.json sample-brief.txt
```

The default paths are `sample-brief.txt` and `generated-brief.json`. A local `.env` file must define `GOOGLE_GENERATIVE_AI_API_KEY` for AI generation.

For a shorter introduction, feature summary, and setup instructions, see [`README.md`](README.md).
