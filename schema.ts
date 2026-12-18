import { z } from "zod";

export const ProjectBriefSchema = z.object({
    projectTitle: z.string().describe("Short, clear title for the project"),
    deliverables: z
        .array(z.string())
        .describe("Concrete items the client is asking for"),
    timelineSignal: z.string().describe("Any deadline or urgency mentioned"),
    missingCriticalInfo: z
        .array(z.string())
        .describe("Key details missing before quoting"),
    clarifyingQuestions: z
        .array(z.string())
        .describe("Specific questions to ask the client"),
    riskLevel: z
        .enum(["low", "medium", "high"])
        .describe("Scope creep or timeline risk"),
});

export type ProjectBrief = z.infer<typeof ProjectBriefSchema>;
