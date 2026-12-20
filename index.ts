import "dotenv/config";
import { readFileSync, writeFileSync } from "node:fs";
import { generateText, Output } from "ai";
import { google } from "@ai-sdk/google";
import { ProjectBriefSchema, type ProjectBrief } from "./schema.js";

// Configuration constants
const DEFAULT_INPUT_PATH = "sample-brief.txt";
const DEFAULT_OUTPUT_PATH = "generated-brief.json";
const API_KEY_ENV_VAR = "GOOGLE_GENERATIVE_AI_API_KEY";

// AI prompt
const BRIEF_PROMPT = `You are a senior product designer and project strategist.
Extract a structured, actionable project brief from this raw client message:`;

// CLI options type
type CliOptions = {
    inputFilePath: string;
    outputFilePath: string;
};

// Parse command-line arguments
function parseCliOptions(): CliOptions {
    const args = process.argv.slice(2);

    let inputFilePath = DEFAULT_INPUT_PATH;
    let outputFilePath = DEFAULT_OUTPUT_PATH;

    let inputProvided = false;
    let outputProvided = false;

    for (let i = 0; i < args.length; i++) {
        const arg = args[i];

        if (arg === "--output") {
            if (outputProvided) {
                throw new Error("--output can only be specified once.");
            }

            const nextArg = args[i + 1];

            if (!nextArg || !nextArg.trim() || nextArg.startsWith("-")) {
                throw new Error("--output requires a filename.");
            }

            outputFilePath = nextArg;
            outputProvided = true;

            i++;
        } else if (arg?.startsWith("-")) {
            throw new Error(`Unknown option: ${arg}`);
        } else if (arg) {
            if (inputProvided) {
                throw new Error("Only one input file is allowed.");
            }

            inputFilePath = arg;
            inputProvided = true;
        }
    }

    return {
        inputFilePath,
        outputFilePath,
    };
}

// Generate a structured project brief using Gemini
async function generateProjectBrief(rawBrief: string): Promise<ProjectBrief> {
    const { output } = await generateText({
        model: google("gemini-3.5-flash-lite"),

        output: Output.object({
            schema: ProjectBriefSchema,
        }),

        prompt: `${BRIEF_PROMPT}

"${rawBrief}"`,
    });

    return output;
}

// Read the client brief
function readBriefFromFile(filePath: string): string {
    return readFileSync(filePath, "utf-8").trim();
}

// Save the generated brief as JSON
function saveBriefToFile(brief: ProjectBrief, filePath: string): void {
    const jsonContent = JSON.stringify(brief, null, 2);

    writeFileSync(filePath, jsonContent, "utf-8");
}

// Extract a readable error message
function getErrorMessage(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
}

// Extract an error code
function getErrorCode(error: unknown): string {
    return error instanceof Error && "code" in error ? String(error.code) : "";
}

// Main CLI application
async function main(): Promise<number> {
    // Step 1: Parse CLI arguments
    let options: CliOptions;

    try {
        options = parseCliOptions();
    } catch (error) {
        console.error(`Error: ${getErrorMessage(error)}`);

        return 1;
    }

    const { inputFilePath, outputFilePath } = options;

    // Step 2: Validate API key
    if (!process.env[API_KEY_ENV_VAR]?.trim()) {
        console.error(
            `Error: ${API_KEY_ENV_VAR} is missing. Add it to a .env file.`,
        );

        return 1;
    }

    // Step 3: Read the input file
    let rawBrief: string;

    try {
        rawBrief = readBriefFromFile(inputFilePath);
    } catch (error) {
        if (getErrorCode(error) === "ENOENT") {
            console.error(`Error: Input file not found: ${inputFilePath}`);
        } else {
            console.error(
                `Error: Could not read input file: ${inputFilePath}. ${getErrorMessage(error)}`,
            );
        }

        return 1;
    }

    // Step 4: Validate input content
    if (!rawBrief) {
        console.error("Error: Input brief is empty.");

        return 1;
    }

    // Step 5: Generate project brief
    let brief: ProjectBrief;

    try {
        brief = await generateProjectBrief(rawBrief);
    } catch (error) {
        console.error(
            `Error: Failed to generate the project brief. ${getErrorMessage(error)}`,
        );

        return 1;
    }

    // Step 6: Save JSON output
    try {
        saveBriefToFile(brief, outputFilePath);
    } catch (error) {
        console.error(
            `Error: Could not save project brief. ${getErrorMessage(error)}`,
        );

        return 1;
    }

    // Step 7: Display successful result
    console.log(JSON.stringify(brief, null, 2));

    console.error(`Project brief successfully saved to ${outputFilePath}`);

    return 0;
}

// Execute application
process.exitCode = await main();
