import { ChatGoogleGenerativeAI } from '@langchain/google-genai';

export type DiagnoseHelpfulness = 'review' | 'tutor' | 'auto-fix';

export interface DiagnosticItem {
	line: number;
	endLine: number;
	severity: 'error' | 'improvement';
	title: string;
	message: string;
	patch?: string;
}

export interface TokenUsage {
	inputTokens: number;
	outputTokens: number;
	totalTokens: number;
}

export interface DiagnoseResult {
	score: number;
	timeComplexity: string;
	spaceComplexity: string;
	optimizationSummary: string;
	suggestions: string[];
	items: DiagnosticItem[];
	tokenUsage?: TokenUsage;
}

export async function runCodeDiagnosis(options: {
	filename: string;
	code: string;
	language: string;
	terminalOutput?: string;
	helpfulness: DiagnoseHelpfulness;
	apiKey: string;
}): Promise<DiagnoseResult> {
	const { filename, code, language, terminalOutput = '', helpfulness, apiKey } = options;

	if (!code || !code.trim()) {
		return {
			score: 100,
			timeComplexity: 'O(1)',
			spaceComplexity: 'O(1)',
			optimizationSummary: 'File is currently empty.',
			suggestions: ['Write some code to analyze complexity and optimizations.'],
			items: []
		};
	}

	const numberedCode = code
		.split('\n')
		.map((lineText, idx) => `${idx + 1}: ${lineText}`)
		.join('\n');

	const helpfulnessRule =
		helpfulness === 'review'
			? `HELPFULNESS = REVIEW (NO SPOILERS):
- Do NOT include "error" items in "items" (the compiler shows errors itself).
- Do NOT reveal how to fix any error or give solution code.
- Only include "improvement" items pointing to lines where optimization/style can improve, without giving away solution code, and set "patch" to null.`
			: helpfulness === 'tutor'
			? `HELPFULNESS = TUTOR (GUIDED LOGIC):
- Include both "error" and "improvement" items with accurate 1-based "line" and "endLine".
- Explain the logical reason behind each issue or bottleneck and ask a guiding question so the user adapts the code themselves.
- NEVER provide fixed code or solution code; always omit "patch".`
			: `HELPFULNESS = AUTO-FIX (FULL SOLUTION):
- Include both "error" and "improvement" items with accurate 1-based "line" and "endLine".
- Provide a clear explanation and set "patch" to the exact replacement code for lines [line..endLine].`;

	const llm = new ChatGoogleGenerativeAI({
		apiKey,
		model: 'gemini-3.5-flash'
	});

	const prompt = `You are a code quality, complexity, and competitive programming analyzer for Forge IDE.
Forge IDE is used for both small interactive programs/college labs and competitive programming.
IMPORTANT: Do NOT flag interactive user prompts (e.g. input("enter: "), printf("Enter ..."), cout << "Enter ...", System.out.print("Enter ...")) as errors or warnings; interactive prompts are normal and intentional for small programs.

Analyze the following file and optional recent terminal output, and return ONLY valid JSON (no markdown fences) matching this exact schema:
{
  "score": number (0 to 100 integer code quality & optimization score),
  "timeComplexity": string (e.g. "O(N log N)"),
  "spaceComplexity": string (e.g. "O(N)"),
  "optimizationSummary": string (concise 1-2 sentence overall review without giving away solution code),
  "suggestions": string[] (2 to 4 concise bullet points on optimization, complexity, or edge cases where the program lacks),
  "items": [
    {
      "line": number,
      "endLine": number,
      "severity": "error" | "improvement",
      "title": string,
      "message": string,
      "patch": string | undefined
    }
  ]
}

${helpfulnessRule}

File: ${filename} (${language})
Code (with 1-based line numbers):
${numberedCode.slice(0, 6000)}

${terminalOutput ? `Recent Terminal Output:\n${terminalOutput.slice(-2000)}` : ''}`;

	const res = await llm.invoke([['human', prompt]]);
	const raw =
		typeof res.content === 'string'
			? res.content
			: Array.isArray(res.content)
			? res.content.map((p) => (typeof p === 'string' ? p : '')).join('')
			: '';

	const jsonText = raw.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
	const parsed = JSON.parse(jsonText);

	const rawItems: any[] = Array.isArray(parsed.items) ? parsed.items : [];
	const filteredItems: DiagnosticItem[] = rawItems
		.filter((item) => {
			if (helpfulness === 'review' && item.severity === 'error') return false;
			return typeof item.line === 'number' && item.line >= 1;
		})
		.map((item) => ({
			line: item.line,
			endLine: typeof item.endLine === 'number' && item.endLine >= item.line ? item.endLine : item.line,
			severity: item.severity === 'error' ? 'error' : 'improvement',
			title: String(item.title || 'Suggestion'),
			message: String(item.message || ''),
			patch: helpfulness === 'auto-fix' && typeof item.patch === 'string' ? item.patch : undefined
		}));

	const usageMeta = (res as any)?.usage_metadata || (res as any)?.response_metadata?.tokenUsage;
	const estInput = Math.ceil(prompt.length / 4);
	const estOutput = Math.ceil(raw.length / 4);
	const inputTokens = Number(usageMeta?.input_tokens ?? usageMeta?.promptTokens ?? estInput) || estInput;
	const outputTokens = Number(usageMeta?.output_tokens ?? usageMeta?.completionTokens ?? estOutput) || estOutput;
	const totalTokens = Number(usageMeta?.total_tokens ?? usageMeta?.totalTokens ?? inputTokens + outputTokens) || (inputTokens + outputTokens);

	return {
		score: typeof parsed.score === 'number' ? Math.max(0, Math.min(100, Math.round(parsed.score))) : 80,
		timeComplexity: String(parsed.timeComplexity || 'O(?)'),
		spaceComplexity: String(parsed.spaceComplexity || 'O(?)'),
		optimizationSummary: String(parsed.optimizationSummary || 'Analysis complete.'),
		suggestions: Array.isArray(parsed.suggestions) ? parsed.suggestions.map(String) : [],
		items: filteredItems,
		tokenUsage: {
			inputTokens,
			outputTokens,
			totalTokens
		}
	};
}
