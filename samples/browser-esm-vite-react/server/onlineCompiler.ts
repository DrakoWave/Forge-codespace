import { ChatGoogleGenerativeAI } from '@langchain/google-genai';

export interface WorkspaceFileInput {
	path: string;
	content: string;
}

export interface ExecutionPlan {
	isRunCommand: boolean;
	entryFilePath: string | null;
	extraFilePaths: string[];
	compiler: string | null;
	needsStdin: boolean;
	stdinSourcePath: string | null;
	stdinHint?: string;
	suggestedSampleStdin?: string;
	usedAI: boolean;
}

export interface OnlineCompileResponse {
	output: string;
	error: string;
	status: string;
	exitCode: number | null;
	time: string | number | null;
	memory: number | null;
	isGuest: boolean;
}

const COMPILER_BY_EXT: Record<string, string> = {
	py: 'python-3.14',
	java: 'openjdk-25',
	cpp: 'g++-15',
	cc: 'g++-15',
	cxx: 'g++-15',
	c: 'gcc-15',
	js: 'nodejs-24',
	mjs: 'nodejs-24',
	ts: 'typescript-deno',
	rs: 'rust-1.93',
	go: 'go-1.26',
	cs: 'dotnet-csharp-10',
	kt: 'kotlin-2.4'
};

const SHELL_ONLY_PREFIXES = [
	'cd',
	'ls',
	'dir',
	'pwd',
	'clear',
	'cls',
	'mkdir',
	'rmdir',
	'rm',
	'del',
	'mv',
	'cp',
	'cat',
	'type',
	'echo',
	'git',
	'npm',
	'npx',
	'exit'
];

const STDIN_REGEX =
	/\b(input\s*\(|sys\.stdin|Scanner\b|BufferedReader\b|System\.in|scanf\s*\(|fscanf\s*\(|fgets\s*\(|getchar\s*\(|cin\s*>>|getline\s*\(|process\.stdin|readline\b)/;

function detectCompilerFromCommandOrPath(command: string, filePath: string | null): string | null {
	if (filePath) {
		const ext = filePath.split('.').pop()?.toLowerCase() || '';
		if (COMPILER_BY_EXT[ext]) return COMPILER_BY_EXT[ext];
	}
	const lower = command.toLowerCase();
	if (/\b(python|py)\b/.test(lower)) return 'python-3.14';
	if (/\b(javac|java)\b/.test(lower)) return 'openjdk-25';
	if (/\b(g\+\+|clang\+\+)\b/.test(lower)) return 'g++-15';
	if (/\b(gcc|clang)\b/.test(lower)) return 'gcc-15';
	if (/\bnode\b/.test(lower)) return 'nodejs-24';
	if (/\bgo\b/.test(lower)) return 'go-1.26';
	if (/\b(rustc|cargo)\b/.test(lower)) return 'rust-1.93';
	return null;
}

function findMatchingFile(
	token: string,
	workspaceFiles: WorkspaceFileInput[]
): WorkspaceFileInput | undefined {
	const cleaned = token.replace(/['"]/g, '').replace(/^\.\//, '');
	return (
		workspaceFiles.find((f) => f.path === cleaned || f.path === `/${cleaned}`) ||
		workspaceFiles.find((f) => f.path.endsWith(`/${cleaned}`)) ||
		workspaceFiles.find((f) => {
			const base = f.path.split('/').pop() || '';
			const baseNoExt = base.replace(/\.[^.]+$/, '');
			return base === cleaned || baseNoExt === cleaned;
		})
	);
}

/**
 * Deterministic fallback planner used when Gemini is offline or no key is configured.
 */
export function buildDeterministicPlan(
	command: string,
	activeFilePath: string | null,
	workspaceFiles: WorkspaceFileInput[]
): ExecutionPlan {
	const trimmed = command.trim();
	const firstWord = trimmed.split(/\s+/)[0]?.toLowerCase() || '';

	if (!trimmed || SHELL_ONLY_PREFIXES.includes(firstWord)) {
		return {
			isRunCommand: false,
			entryFilePath: null,
			extraFilePaths: [],
			compiler: null,
			needsStdin: false,
			stdinSourcePath: null,
			usedAI: false
		};
	}

	// Check for `< inputFile` redirection
	let stdinSourcePath: string | null = null;
	const redirMatch = trimmed.match(/<\s*([^\s;&|]+)/);
	if (redirMatch?.[1]) {
		const matchedInput = findMatchingFile(redirMatch[1], workspaceFiles);
		if (matchedInput) stdinSourcePath = matchedInput.path;
	}
	if (!stdinSourcePath) {
		const defaultInput = workspaceFiles.find((f) =>
			/\/?(input|in)\.txt$/i.test(f.path)
		);
		if (defaultInput) stdinSourcePath = defaultInput.path;
	}

	// Find entry file from command tokens (preferring source extensions)
	const tokens = trimmed.split(/\s+/);
	let entryFile: WorkspaceFileInput | undefined;
	for (let i = tokens.length - 1; i >= 0; i--) {
		const tok = tokens[i];
		if (tok.startsWith('-') || tok === '&&' || tok === ';' || tok === '<') continue;
		const candidate = findMatchingFile(tok, workspaceFiles);
		if (candidate && candidate.path !== stdinSourcePath) {
			entryFile = candidate;
			break;
		}
	}

	if (!entryFile && activeFilePath) {
		entryFile = workspaceFiles.find((f) => f.path === activeFilePath);
	}

	const isExplicitRun =
		/^\.\//.test(trimmed) ||
		/\b(python|py|javac|java|g\+\+|gcc|clang|clang\+\+|node|ts-node|rustc|cargo|go|kotlinc|dotnet)\b/i.test(
			trimmed
		);

	if (!isExplicitRun || !entryFile) {
		return {
			isRunCommand: false,
			entryFilePath: null,
			extraFilePaths: [],
			compiler: null,
			needsStdin: false,
			stdinSourcePath: null,
			usedAI: false
		};
	}

	const compiler = detectCompilerFromCommandOrPath(trimmed, entryFile.path);
	const needsStdin = STDIN_REGEX.test(entryFile.content || '');

	return {
		isRunCommand: Boolean(compiler),
		entryFilePath: entryFile.path,
		extraFilePaths: [],
		compiler,
		needsStdin,
		stdinSourcePath,
		usedAI: false
	};
}

/**
 * Uses Gemini (when available) to decide whether a terminal command is a compile/run
 * command, which workspace files to bundle, and whether stdin is required.
 * Falls back cleanly to deterministic planning when AI is offline.
 */
export async function planOnlineExecution(options: {
	command: string;
	activeFilePath: string | null;
	workspaceFiles: WorkspaceFileInput[];
	geminiApiKey?: string;
}): Promise<ExecutionPlan> {
	const { command, activeFilePath, workspaceFiles, geminiApiKey } = options;
	const fallback = buildDeterministicPlan(command, activeFilePath, workspaceFiles);

	// Fast-skip AI for obvious non-run shell commands
	if (!fallback.isRunCommand && SHELL_ONLY_PREFIXES.includes(command.trim().split(/\s+/)[0]?.toLowerCase() || '')) {
		return fallback;
	}

	if (!geminiApiKey || geminiApiKey.trim().length < 15) {
		return fallback;
	}

	try {
		const llm = new ChatGoogleGenerativeAI({
			apiKey: geminiApiKey,
			model: 'gemini-3.5-flash'
		});

		const fileSummary = workspaceFiles
			.slice(0, 20)
			.map((f) => `--- ${f.path} ---\n${(f.content || '').slice(0, 1200)}`)
			.join('\n\n');

		const prompt = `You are a build planner for the Forge IDE Online Compiler.
Given the user's terminal command, active editor file, and workspace files, return ONLY valid JSON (no markdown fences) with this exact shape:
{
  "isRunCommand": boolean,
  "entryFilePath": string | null,
  "extraFilePaths": string[],
  "compiler": string | null,
  "needsStdin": boolean,
  "stdinSourcePath": string | null,
  "stdinHint": string,
  "suggestedSampleStdin": string
}

Rules:
1. "isRunCommand" is true ONLY if the command compiles or runs code (e.g. javac, java, python, g++, gcc, node, go run, ./a.out). Shell navigation/utility commands (cd, ls, dir, pwd, clear, mkdir, git, npm) must have isRunCommand=false.
2. "compiler" must be one of: "python-3.14", "openjdk-25", "g++-15", "gcc-15", "nodejs-24", "typescript-deno", "rust-1.93", "go-1.26", "dotnet-csharp-10", "kotlin-2.4".
3. "entryFilePath" must be an exact path from the workspace list. "extraFilePaths" lists any helper source files imported/used by the entry file.
4. "needsStdin" is true if the program reads standard input (Scanner, System.in, cin, scanf, input(), sys.stdin, readline).
5. "stdinSourcePath": if the command redirects "< file" or an input file like "/input.txt" exists, set its exact path; otherwise null.
6. If "needsStdin" is true and "stdinSourcePath" is null, provide a short 1-line "stdinHint" describing expected input and a simple valid "suggestedSampleStdin" string.

Terminal Command: ${command}
Active File: ${activeFilePath || 'None'}

Workspace Files:
${fileSummary}`;

		const res = await llm.invoke([['human', prompt]]);
		const raw =
			typeof res.content === 'string'
				? res.content
				: Array.isArray(res.content)
				? res.content.map((p) => (typeof p === 'string' ? p : '')).join('')
				: '';

		const jsonText = raw.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
		const parsed = JSON.parse(jsonText);

		if (!parsed.isRunCommand) {
			return {
				isRunCommand: false,
				entryFilePath: null,
				extraFilePaths: [],
				compiler: null,
				needsStdin: false,
				stdinSourcePath: null,
				usedAI: true
			};
		}

		return {
			isRunCommand: true,
			entryFilePath: parsed.entryFilePath || fallback.entryFilePath,
			extraFilePaths: Array.isArray(parsed.extraFilePaths) ? parsed.extraFilePaths : [],
			compiler: parsed.compiler || fallback.compiler,
			needsStdin: Boolean(parsed.needsStdin),
			stdinSourcePath: parsed.stdinSourcePath || fallback.stdinSourcePath,
			stdinHint: parsed.stdinHint || undefined,
			suggestedSampleStdin: parsed.suggestedSampleStdin || undefined,
			usedAI: true
		};
	} catch (err) {
		console.warn('[onlineCompiler] AI planner failed, using deterministic fallback:', err);
		return fallback;
	}
}

/**
 * Executes code via https://api.onlinecompiler.io/
 * Uses /api/run-code-sync/ when ONLINECOMPILER_API_KEY is available (supports multi-file),
 * or /api/guest/run-code/ when no API key is configured.
 */
export async function executeOnlineCompiler(options: {
	compiler: string;
	code: string;
	input?: string;
	extraFiles?: { name: string; content: string }[];
	apiKey?: string;
}): Promise<OnlineCompileResponse> {
	const { compiler, code, input = '', extraFiles = [], apiKey } = options;
	const hasKey = Boolean(apiKey && apiKey.trim().length > 0);

	const endpoint = hasKey
		? 'https://api.onlinecompiler.io/api/run-code-sync/'
		: 'https://api.onlinecompiler.io/api/guest/run-code/';

	const payload: Record<string, any> = {
		compiler,
		code,
		input
	};

	if (hasKey && extraFiles.length > 0) {
		payload.files = extraFiles.map((f) => ({
			name: f.name.replace(/^\/+/, ''),
			content: f.content,
			encoding: 'utf-8'
		}));
	}

	if (!hasKey) {
		payload.time_limit = 5;
	}

	const headers: Record<string, string> = {
		'Content-Type': 'application/json'
	};
	if (hasKey && apiKey) {
		headers['Authorization'] = apiKey.trim();
	}

	const response = await fetch(endpoint, {
		method: 'POST',
		headers,
		body: JSON.stringify(payload)
	});

	const data: any = await response.json().catch(() => ({}));
	if (!response.ok) {
		throw new Error(data?.error || data?.detail || `OnlineCompiler HTTP ${response.status}`);
	}

	return {
		output: data?.output || '',
		error: data?.error || '',
		status: data?.status || 'completed',
		exitCode: typeof data?.exit_code === 'number' ? data.exit_code : null,
		time: data?.time ?? null,
		memory: typeof data?.memory === 'number' ? data.memory : null,
		isGuest: !hasKey
	};
}
