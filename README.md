# ai-brief-cli

A lightweight TypeScript CLI tool that converts messy, unstructured client messages into a schema-validated Project Brief JSON with deliverables, timeline signals, missing critical info, clarifying questions, and scope-risk level.

## The Problem
Freelancers, designers, and agencies waste hours going back and forth on vague DMs and emails before they can quote a project accurately.

## Tech Stack
- TypeScript + Node.js (`tsx`)
- Vercel AI SDK (`generateText` + `Output.object`)
- Zod (strict schema validation)
- Google Gemini API (`gemini-3.5-flash-lite`)

## Run Locally
1. Install dependencies: `npm install`
2. Add your API key to `.env`:
   `GOOGLE_GENERATIVE_AI_API_KEY=your_key_here`
3. Run against a sample brief:
   `npx tsx index.ts sample-brief.txt`

## Before & After
**Input (`sample-brief.txt`):**
> Hi Dera, my friend gave me your number. We are launching a skincare brand in Lagos next month and need a logo, packaging labels, and a simple site where people can order. Budget is flexible but we want to move fast.

**Output:**
```json
{
  "projectTitle": "Skincare Brand Launch",
  "deliverables": [
    "Logo",
    "Packaging labels",
    "Simple e-commerce website for ordering"
  ],
  "timelineSignal": "Launching next month in Lagos, want to move fast",
  "missingCriticalInfo": [
    "Exact launch date",
    "Product catalog size and types of packaging",
    "E-commerce platform preferences or payment gateway requirements",
    "Brand identity direction or assets"
  ],
  "clarifyingQuestions": [
    "What is the exact launch date next month?",
    "How many products and package types need labels designed?",
    "Do you have existing brand guidelines, or are we starting from scratch with the logo?",
    "What payment methods and delivery logistics need to be integrated into the website?"
  ],
  "riskLevel": "high"
}
