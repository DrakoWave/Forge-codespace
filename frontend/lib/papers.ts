export type LanguageId = 'bash' | 'c' | 'python' | 'java' | 'sql'

export type Question = {
  title: string
  marks: number
}

export type Paper = {
  id: string
  title: string
  language: LanguageId
  solved: number
  questions: Question[]
  exam?: boolean
}

export type QuestionStatus = 'solved' | 'in-progress' | 'not-started'

export const LANGUAGES: { id: LanguageId; label: string }[] = [
  { id: 'bash', label: 'Bash' },
  { id: 'c', label: 'C' },
  { id: 'python', label: 'Python' },
  { id: 'java', label: 'Java' },
  { id: 'sql', label: 'SQL' },
]

function makePaper(
  id: string,
  title: string,
  language: LanguageId,
  solved: number,
  questions: [string, number][],
  exam = false
): Paper {
  return {
    id,
    title,
    language,
    solved,
    questions: questions.map(([questionTitle, marks]) => ({ title: questionTitle, marks })),
    exam,
  }
}

export const PAPERS: Paper[] = [
  makePaper('linux-shell-lab', 'Linux shell lab: files, permissions and pipes', 'bash', 4, [
    ['File operations menu', 5],
    ['wc: count lines, words and characters', 4],
    ['File organiser by extension', 6],
    ['Recursive directory size', 5],
    ['Top five largest files with pipes', 6],
    ['Permission audit for a directory tree', 5],
    ['Safe delete with a trash directory', 6],
    ['Search and replace across files', 5],
    ['Archive and restore a project folder', 4],
    ['Process monitor with ps and grep', 5],
    ['Disk usage report by user', 6],
    ['Log rotation script', 6],
    ['Cron-style backup wrapper', 5],
    ['Environment setup for a new lab machine', 4],
    ['Shell lab practical exam', 10],
  ], true),
  makePaper('awk-and-sed', 'Text processing with awk and sed', 'bash', 0, [
    ['Field extraction with awk', 5],
    ['Pattern substitution with sed', 5],
    ['Line numbering and blank-line removal', 4],
    ['Summarise a CSV with associative arrays', 6],
    ['In-place edits with a backup suffix', 4],
    ['Filter log lines by status code', 5],
    ['Multi-file report with FILENAME', 6],
    ['Range patterns in sed', 5],
    ['Word frequency counter', 6],
    ['Normalise whitespace in a data file', 4],
    ['Join two files with awk', 6],
    ['Practical exam: access log report', 10],
  ]),
  makePaper('shell-scripting-basics', 'Shell scripting basics: loops and conditionals', 'bash', 10, [
    ['Even or odd', 4],
    ['Largest of three numbers', 4],
    ['Factorial using a loop', 5],
    ['Sum of digits', 5],
    ['Reverse a string', 4],
    ['Check for a palindrome', 5],
    ['Menu-driven calculator', 6],
    ['Fibonacci series', 5],
    ['Count vowels in a file', 5],
    ['Practical exam: student grade report', 10],
  ]),
  makePaper('quadratic-roots', 'Roots of a quadratic equation', 'c', 6, [
    ['Roots of a quadratic equation', 6],
    ['Sum and product of roots', 4],
    ['Matrix addition and multiplication', 6],
    ['Transpose of a matrix', 4],
    ['String palindrome without library functions', 5],
    ['Bubble sort with pass count', 5],
    ['Binary search in a sorted array', 5],
    ['Practical exam: polynomial evaluator', 10],
  ]),
  makePaper('cpu-scheduling', 'CPU scheduling: FCFS, SJF and round robin', 'c', 3, [
    ['FCFS scheduling', 6],
    ['SJF scheduling (non-preemptive)', 6],
    ['Round robin scheduling', 6],
    ['Priority scheduling', 6],
    ['SRTF scheduling', 7],
    ['Gantt chart generator', 5],
    ['Average waiting and turnaround time', 5],
    ['Compare FCFS and SJF on the same input', 6],
    ['Multi-level queue simulation', 8],
    ['Practical exam: scheduler report', 10],
  ]),
  makePaper('ipc-fifo-chat', 'Inter-process communication with FIFO', 'c', 0, [
    ['FIFO chat between two processes', 8],
    ['Named pipe file transfer', 6],
    ['Shared memory producer-consumer', 8],
    ['Message queue: sender and receiver', 7],
    ['Signal handling with sigaction', 6],
    ['Two-way chat with two FIFOs', 8],
    ['Practical exam: chat server with logging', 10],
  ]),
  makePaper('file-operations-menu', 'File operations menu using system calls', 'c', 2, [
    ['File operations menu', 6],
    ['Copy a file with read and write', 5],
    ['Count characters, words and lines', 5],
    ['Reverse the contents of a file', 5],
    ['Merge two files into a third', 5],
    ['Append records to a file', 4],
    ['Delete a record by roll number', 6],
    ['List files in a directory with stat', 6],
    ['Lock a file during writes', 6],
    ['Practical exam: mini file manager', 10],
  ]),
  makePaper('python-fundamentals', 'Python fundamentals: strings, lists and dictionaries', 'python', 10, [
    ['Reverse words in a sentence', 4],
    ['Character frequency dictionary', 5],
    ['Remove duplicates while preserving order', 4],
    ['Matrix multiplication with nested lists', 6],
    ['Palindrome and anagram check', 4],
    ['Prime numbers with a sieve', 5],
    ['File word count', 4],
    ['Student marks report from a CSV', 6],
    ['List comprehensions practice', 4],
    ['Recursive binary search', 5],
    ['Exception-safe number parser', 5],
    ['Practical exam: inventory manager', 10],
  ]),
  makePaper('file-organiser', 'File organiser: sort a directory by extension', 'python', 3, [
    ['File organiser by extension', 6],
    ['Dry-run mode with a report', 5],
    ['Handle name collisions', 5],
    ['Undo the last organisation', 7],
    ['Sort by modified date', 5],
    ['Skip hidden files and folders', 4],
    ['Command-line arguments with argparse', 5],
    ['Practical exam: scheduled organiser', 10],
  ]),
  makePaper('data-analysis-pandas', 'Introductory data analysis with pandas', 'python', 0, [
    ['Read and inspect a CSV', 4],
    ['Select and filter rows', 5],
    ['Group by department and aggregate', 6],
    ['Handle missing values', 5],
    ['Merge two data frames', 6],
    ['Pivot table of marks by subject', 6],
    ['Plot a bar chart with matplotlib', 5],
    ['Rolling average of attendance', 6],
    ['Export a summary report', 5],
    ['Practical exam: placement dashboard', 10],
  ]),
  makePaper('java-oop-lab', 'Java OOP lab: classes, inheritance and interfaces', 'java', 7, [
    ['Student class with constructors', 4],
    ['Method overloading: area calculator', 4],
    ['Inheritance: employee hierarchy', 6],
    ['Abstract class: shape area', 5],
    ['Interface: payable and tax', 6],
    ['Exception handling: bank withdrawal', 5],
    ['Custom exception: invalid age', 5],
    ['Collections: sort students by marks', 6],
    ['File I/O: read a student record', 5],
    ['Multithreading: ticket counter', 7],
    ['Generic box class', 5],
    ['Practical exam: library management', 10],
  ]),
  makePaper('jdbc-student-records', 'Student records with JDBC and MySQL', 'java', 0, [
    ['Connect to MySQL with JDBC', 5],
    ['Create a table from Java', 5],
    ['Insert student records with PreparedStatement', 6],
    ['Fetch records into a list', 6],
    ['Update marks by roll number', 5],
    ['Delete a record with confirmation', 5],
    ['Transaction rollback on failure', 7],
    ['CallableStatement for a stored procedure', 7],
    ['Practical exam: records console app', 10],
  ]),
  makePaper('sql-queries-lab', 'SQL queries lab: joins, aggregates and subqueries', 'sql', 5, [
    ['Create tables with constraints', 5],
    ['Insert and update sample rows', 4],
    ['Select with WHERE and ORDER BY', 4],
    ['Aggregate functions: count, sum, avg', 5],
    ['GROUP BY with HAVING', 5],
    ['Inner join: students and marks', 6],
    ['Left join: departments without students', 6],
    ['Self join: employee manager', 6],
    ['Subquery: above-average marks', 6],
    ['Correlated subquery: top scorer per subject', 7],
    ['Set operations: union and intersect', 5],
    ['Views and indexes', 5],
    ['Window functions: rank by marks', 8],
    ['Practical exam: college database report', 10],
  ]),
  makePaper('plsql-procedures', 'PL/SQL procedures, cursors and triggers', 'sql', 0, [
    ['Anonymous block with variables', 4],
    ['Procedure: raise marks by 5%', 6],
    ['Function: grade from marks', 5],
    ['Cursor: list students by department', 6],
    ['Parameterised cursor with FOR loop', 6],
    ['Exception handling: no data found', 5],
    ['Trigger: audit log on update', 7],
    ['Practical exam: fee management package', 10],
  ]),
]

export function isLanguageId(value: unknown): value is LanguageId {
  return typeof value === 'string' && LANGUAGES.some((language) => language.id === value)
}

export function languageLabel(id: LanguageId): string {
  return LANGUAGES.find((language) => language.id === id)?.label ?? id
}

export function getPaper(id: string): Paper | undefined {
  return PAPERS.find((paper) => paper.id === id)
}

export function papersByLanguage(language: LanguageId): Paper[] {
  return PAPERS.filter((paper) => paper.language === language)
}

export function paperMarks(paper: Paper): number {
  return paper.questions.reduce((sum, question) => sum + question.marks, 0)
}

export function paperPercent(paper: Paper): number {
  if (paper.questions.length === 0) return 0
  return Math.round((paper.solved / paper.questions.length) * 100)
}

export function paperStatus(paper: Paper): QuestionStatus {
  if (paper.questions.length === 0) return 'not-started'
  if (paper.solved >= paper.questions.length) return 'solved'
  if (paper.solved > 0) return 'in-progress'
  return 'not-started'
}

export function questionStatus(index: number, solved: number, total: number): QuestionStatus {
  if (index < solved) return 'solved'
  if (index === solved && solved > 0 && solved < total) return 'in-progress'
  return 'not-started'
}

export function questionId(index: number): string {
  return `q${index + 1}`
}

export function parseQuestionId(qid: string): number | null {
  const match = /^q([1-9]\d*)$/.exec(qid)
  if (!match) return null
  return Number(match[1])
}
