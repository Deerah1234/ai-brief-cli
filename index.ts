import "dotenv/config";
import { readFileSync, writeFileSync } from "node:fs";
import { generateText, Output } from "ai";
import { google } from "@ai-sdk/google";
import { ProjectBriefSchema, type ProjectBrief } from "./schema.js";

const DEFAULT_INPUT_PATH = "sample-brief.txt";
const DEFAULT_OUTPUT_PATH = "generated-brief.json";
const API_KEY_ENV_VAR = "GOOGLE_GENERATIVE_AI_API_KEY";

const BRIEF_PROMPT = `You are a senior product designer and project strategist.
Extract a structured, actionable project brief from this raw client message:

`;

async function generateProjectBrief(rawBrief: string): Promise<ProjectBrief> {
    const { output } = await generateText({
        model: google("gemini-3.5-flash-lite"),
        output: Output.object({ schema: ProjectBriefSchema }),
        prompt: `${BRIEF_PROMPT}"${rawBrief}"`,
    });

    return output;
}

function readBriefFromFile(filePath: string): string {
    return readFileSync(filePath, "utf-8").trim();
}

function saveBriefToFile(brief: ProjectBrief, filePath: string): void {
    writeFileSync(filePath, JSON.stringify(brief, null, 2), "utf-8");
}

function getErrorMessage(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
}

function getErrorCode(error: unknown): string {
    return error instanceof Error && "code" in error ? String(error.code) : "";
}

async function main(): Promise<number> {
    if (!process.env[API_KEY_ENV_VAR]?.trim()) {
        console.error(
            `Error: ${API_KEY_ENV_VAR} is missing. Add it to a .env file.`,
        );
        return 1;
    }

    const filePath = process.argv[2] ?? DEFAULT_INPUT_PATH;

    try {
        const rawBrief = readBriefFromFile(filePath);

        if (!rawBrief) {
            console.error("Error: Input brief is empty.");
            return 1;
        }

        let brief: ProjectBrief;

        try {
            brief = await generateProjectBrief(rawBrief);
        } catch (error) {
            console.error(
                `Error: Failed to generate the project brief. ${getErrorMessage(error)}`,
            );
            return 1;
        }

        console.log(JSON.stringify(brief, null, 2));

        try {
            saveBriefToFile(brief, DEFAULT_OUTPUT_PATH);
            console.log(
                `Project brief successfully saved to ${DEFAULT_OUTPUT_PATH}`,
            );
            return 0;
        } catch (error) {
            console.error(
                `Error: Could not save project brief. ${getErrorMessage(error)}`,
            );
            return 1;
        }
    } catch (error) {
        if (getErrorCode(error) === "ENOENT") {
            console.error(`Error: Input file not found: ${filePath}`);
        } else {
            console.error(`Error: Could not read input file: ${filePath}`);
        }
        return 1;
    }
}

process.exitCode = await main();
