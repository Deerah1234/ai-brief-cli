import "dotenv/config";
import { readFileSync } from "node:fs";
import { generateText, Output } from "ai";
import { google } from "@ai-sdk/google";
import { ProjectBriefSchema } from "./schema.js";

async function main() {
    if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim()) {
        console.error(
            "Error: GOOGLE_GENERATIVE_AI_API_KEY is missing. Add it to a .env file.",
        );
        process.exitCode = 1;
        return;
    }

    const filePath = process.argv[2] ?? "sample-brief.txt";
    let rawBrief: string;

    try {
        rawBrief = readFileSync(filePath, "utf-8").trim();
    } catch (error) {
        const code = error instanceof Error && "code" in error
            ? String(error.code)
            : "";
        if (code === "ENOENT") {
            console.error(`Error: Input file not found: ${filePath}`);
        } else {
            console.error(`Error: Could not read input file: ${filePath}`);
        }
        process.exitCode = 1;
        return;
    }

    if (!rawBrief) {
        console.error("Error: Input brief is empty.");
        process.exitCode = 1;
        return;
    }

    try {
        const { output } = await generateText({
            model: google("gemini-3.5-flash-lite"),
            output: Output.object({ schema: ProjectBriefSchema }),
            prompt: `You are a senior product designer and project strategist.
Extract a structured, actionable project brief from this raw client message:

"${rawBrief}"`,
        });

        console.log(JSON.stringify(output, null, 2));
    } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        console.error(`Error: Failed to generate the project brief. ${message}`);
        process.exitCode = 1;
    }
}

await main();
