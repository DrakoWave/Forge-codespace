import { getPaper, languageLabel, parseQuestionId, type LanguageId, type Paper } from './papers'

/**
 * Question content seam. getQuestion() is the only read the workspace page
 * makes; swap its body for a backend call and the UI stays unchanged.
 */

export type TestCase = {
  id: string
  label: string
  input: string
  expected: string
}

export type SubmissionVerdict = 'accepted' | 'wrong-answer' | 'compile-error' | 'timeout'

export type SubmissionAttempt = {
  id: string
  at: string
  result: SubmissionVerdict
  passed: number
  total: number
}

export type QuestionDetail = {
  id: string
  number: number
  paperId: string
  paperTitle: string
  language: LanguageId
  title: string
  marks: number
  statement: string[]
  inputFormat: string
  outputFormat: string
  sample: { input: string; output: string }
  testCases: TestCase[]
  hiddenCount: number
  submissions: SubmissionAttempt[]
}

export const FILE_NAMES: Record<LanguageId, string> = {
  bash: 'main.sh',
  c: 'main.c',
  python: 'main.py',
  java: 'Main.java',
  sql: 'query.sql',
}

export const MONACO_LANGUAGES: Record<LanguageId, string> = {
  bash: 'shell',
  c: 'c',
  python: 'python',
  java: 'java',
  sql: 'sql',
}

export const STARTER_TEMPLATES: Record<LanguageId, string> = {
  bash: `#!/usr/bin/env bash
set -euo pipefail

# TODO: read input and print the result
`,
  c: `#include <stdio.h>

int main(void) {
    // TODO: read input and print the result
    return 0;
}
`,
  python: `import sys


def main() -> None:
    # TODO: read input and print the result
    pass


if __name__ == "__main__":
    main()
`,
  java: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        // TODO: read input and print the result
    }
}
`,
  sql: `-- TODO: write your query
SELECT 1;
`,
}

type QuestionContent = {
  statement: string[]
  inputFormat: string
  outputFormat: string
  sample: { input: string; output: string }
  testCases: [label: string, input: string, expected: string][]
}

const CONTENT: Record<string, QuestionContent> = {
  'linux-shell-lab:q1': {
    statement: [
      'Write a shell script that shows a numbered menu for managing a file called records.txt in the current directory.',
      'The menu has five options: 1) create the file, 2) append a line, 3) display the file, 4) delete the file, 5) exit. Read the chosen option from standard input and print one status line for each action.',
    ],
    inputFormat: 'A sequence of menu choices, one per line. Choice 2 is followed by the line to append to the file.',
    outputFormat: 'One status line per action: created, appended, displayed, deleted or bye.',
    sample: {
      input: '1\n2\nhello lab\n3\n5',
      output: 'created\nappended\nhello lab\ndisplayed\nbye',
    },
    testCases: [
      ['Create, append and display', '1\n2\nhello lab\n3\n5', 'created\nappended\nhello lab\ndisplayed\nbye'],
      ['Delete then exit', '1\n4\n5', 'created\ndeleted\nbye'],
      [
        'Append twice',
        '1\n2\nfirst\n2\nsecond\n3\n5',
        'created\nappended\nappended\nfirst\nsecond\ndisplayed\nbye',
      ],
    ],
  },
  'linux-shell-lab:q2': {
    statement: [
      'Write a shell script that reads text from standard input and prints the number of lines, words and characters, in that order, separated by single spaces.',
      'A word is a run of non-whitespace characters. Count every character except the final newline.',
    ],
    inputFormat: 'Zero or more lines of text.',
    outputFormat: 'One line: <lines> <words> <characters>.',
    sample: {
      input: 'the quick brown fox\njumps over the lazy dog\n',
      output: '2 9 43',
    },
    testCases: [
      ['Two lines', 'the quick brown fox\njumps over the lazy dog\n', '2 9 43'],
      ['Single word', 'forge\n', '1 1 5'],
      ['Empty input', '', '0 0 0'],
    ],
  },
  'linux-shell-lab:q3': {
    statement: [
      'You are given a newline-separated list of file names in the current directory. Write a shell script that moves each file into a folder named after its extension: documents for .pdf, .doc and .txt, images for .png and .jpg, and archives for .zip and .tar.',
      'Print one line per file in the form moved: <file> -> <folder>/ in the order the files were given. Files with an unknown extension go to other/.',
    ],
    inputFormat: 'The first line contains an integer n, the number of files. The next n lines each contain a file name.',
    outputFormat: 'n lines, each in the form moved: <file> -> <folder>/.',
    sample: {
      input: '4\nreport.pdf\nphoto.png\nnotes.txt\nbackup.zip',
      output:
        'moved: report.pdf -> documents/\nmoved: photo.png -> images/\nmoved: notes.txt -> documents/\nmoved: backup.zip -> archives/',
    },
    testCases: [
      [
        'Mixed extensions',
        '4\nreport.pdf\nphoto.png\nnotes.txt\nbackup.zip',
        'moved: report.pdf -> documents/\nmoved: photo.png -> images/\nmoved: notes.txt -> documents/\nmoved: backup.zip -> archives/',
      ],
      ['Unknown extension', '2\nscript.sh\nREADME', 'moved: script.sh -> other/\nmoved: README -> other/'],
      ['Single archive', '1\nproject.tar', 'moved: project.tar -> archives/'],
    ],
  },
  'linux-shell-lab:q5': {
    statement: [
      'You are given a list of files with their sizes in bytes, in the form <size> <name>. Print the five largest files, largest first, in the form <name> <size>.',
      'If two files have the same size, keep the order in which they were given.',
    ],
    inputFormat:
      'The first line contains n, the number of files. The next n lines each contain a size and a file name separated by a space.',
    outputFormat: 'Up to five lines, each <name> <size>, largest first.',
    sample: {
      input:
        '7\n1200 notes.txt\n5400 report.pdf\n980 photo.png\n5400 backup.zip\n3100 data.csv\n7600 archive.tar\n150 readme.md',
      output: 'archive.tar 7600\nreport.pdf 5400\nbackup.zip 5400\ndata.csv 3100\nnotes.txt 1200',
    },
    testCases: [
      [
        'Seven files',
        '7\n1200 notes.txt\n5400 report.pdf\n980 photo.png\n5400 backup.zip\n3100 data.csv\n7600 archive.tar\n150 readme.md',
        'archive.tar 7600\nreport.pdf 5400\nbackup.zip 5400\ndata.csv 3100\nnotes.txt 1200',
      ],
      ['Fewer than five', '3\n10 a.txt\n30 b.txt\n20 c.txt', 'b.txt 30\nc.txt 20\na.txt 10'],
      ['Ties keep input order', '6\n50 a\n50 b\n50 c\n50 d\n50 e\n50 f', 'a 50\nb 50\nc 50\nd 50\ne 50'],
    ],
  },
  'shell-scripting-basics:q1': {
    statement: [
      'Write a shell script that reads an integer n and prints even if it is divisible by 2, otherwise odd.',
    ],
    inputFormat: 'One integer n.',
    outputFormat: 'even or odd.',
    sample: { input: '7', output: 'odd' },
    testCases: [
      ['Odd number', '7', 'odd'],
      ['Even number', '12', 'even'],
      ['Zero', '0', 'even'],
    ],
  },
  'quadratic-roots:q1': {
    statement: [
      'Write a C program that reads the coefficients a, b and c of a quadratic equation ax^2 + bx + c = 0 and prints its real roots.',
      'If the discriminant is positive, print two roots with two decimal places. If it is zero, print one root. If it is negative, print no real roots.',
    ],
    inputFormat: 'One line with three integers a, b and c, where a is not zero.',
    outputFormat: 'Two roots, one root, or no real roots.',
    sample: { input: '1 -5 6', output: '2.00 3.00' },
    testCases: [
      ['Two real roots', '1 -5 6', '2.00 3.00'],
      ['Repeated root', '1 -4 4', '2.00'],
      ['No real roots', '1 2 5', 'no real roots'],
    ],
  },
  'python-fundamentals:q1': {
    statement: [
      'Write a Python program that reads a sentence and prints its words in reverse order, separated by single spaces.',
      'Words are separated by one or more spaces. Do not reverse the letters inside a word.',
    ],
    inputFormat: 'One line containing the sentence.',
    outputFormat: 'One line with the words in reverse order.',
    sample: { input: 'forge lab is live', output: 'live is lab forge' },
    testCases: [
      ['Four words', 'forge lab is live', 'live is lab forge'],
      ['Extra spaces', '  one   two  three ', 'three two one'],
      ['Single word', 'hello', 'hello'],
    ],
  },
  'python-fundamentals:q2': {
    statement: [
      'Write a Python program that reads a line of text and prints each distinct character with its count, one per line, in alphabetical order.',
      'Ignore spaces. Each line is formatted as <char> <count>.',
    ],
    inputFormat: 'One line of text.',
    outputFormat: 'One line per distinct character: <char> <count>.',
    sample: { input: 'banana', output: 'a 3\nb 1\nn 2' },
    testCases: [
      ['banana', 'banana', 'a 3\nb 1\nn 2'],
      ['Repeated letters', 'letter', 'e 2\nl 1\nr 1\nt 2'],
      ['Single character', 'z', 'z 1'],
    ],
  },
  'java-oop-lab:q1': {
    statement: [
      'Create a class Student with fields roll (String), name (String) and marks (int). Provide a constructor that takes all three values and a method summary() that returns roll, name and marks separated by single spaces.',
      'Read one student record from standard input and print the result of summary().',
    ],
    inputFormat: 'One line with roll number, name and marks separated by spaces.',
    outputFormat: 'One line: <roll> <name> <marks>.',
    sample: { input: '21CS042 Aarav 88', output: '21CS042 Aarav 88' },
    testCases: [
      ['One student', '21CS042 Aarav 88', '21CS042 Aarav 88'],
      ['Different marks', '21CS007 Meera 95', '21CS007 Meera 95'],
      ['Zero marks', '21CS101 Kabir 0', '21CS101 Kabir 0'],
    ],
  },
  'sql-queries-lab:q6': {
    statement: [
      'The lab schema has two tables: students(roll, name, dept_id) and marks(roll, subject, score).',
      'Write a query that returns the name, subject and score of every student who has a mark record, ordered by score from highest to lowest, then by name.',
    ],
    inputFormat: 'No input. The query runs against the lab database.',
    outputFormat: 'Columns: name, subject, score.',
    sample: {
      input: '-- no input',
      output: 'Aarav | DBMS | 92\nMeera | DBMS | 88\nKabir | OS | 81',
    },
    testCases: [
      ['All matching rows', '-- no input', 'Aarav | DBMS | 92\nMeera | DBMS | 88\nKabir | OS | 81'],
      [
        'Students without marks are excluded',
        '-- no input',
        'Aarav | DBMS | 92\nMeera | DBMS | 88\nKabir | OS | 81\nDiya | OS | 74',
      ],
      [
        'Ties ordered by name',
        '-- no input',
        'Aarav | DBMS | 92\nMeera | DBMS | 88\nKabir | OS | 81\nDiya | OS | 74\nIshan | DBMS | 74',
      ],
    ],
  },
}

function buildFallbackContent(paper: Paper, title: string): QuestionContent {
  if (paper.language === 'sql') {
    return {
      statement: [
        `Write a SQL query for the task "${title}".`,
        `The query runs against the lab schema for ${paper.title}. Return the rows described by the task, ordered as specified.`,
      ],
      inputFormat: 'No input. The query runs against the lab database.',
      outputFormat: 'A result set with the columns required by the task.',
      sample: { input: '-- no input', output: 'result_1\nresult_2\nresult_3' },
      testCases: [
        ['Sample rows', '-- no input', 'result_1\nresult_2\nresult_3'],
        ['Single row', '-- no input', 'result_1'],
        ['Empty result', '-- no input', ''],
      ],
    }
  }

  const lang = languageLabel(paper.language)
  return {
    statement: [
      `Write a ${lang} program for the task "${title}".`,
      'Read the input from standard input, apply the task, and print the result to standard output.',
    ],
    inputFormat: 'The first line contains an integer n. The next n lines contain one value each.',
    outputFormat: 'Print the result on a single line.',
    sample: { input: '3\n10\n20\n30', output: '60' },
    testCases: [
      ['Sample values', '3\n10\n20\n30', '60'],
      ['Single value', '1\n7', '7'],
      ['Five values', '5\n1\n2\n3\n4\n5', '15'],
    ],
  }
}

function buildSubmissions(total: number): SubmissionAttempt[] {
  return [
    { id: 's1', at: '12 Dec 14:32', result: 'wrong-answer', passed: Math.max(0, total - 1), total },
    { id: 's2', at: '12 Dec 13:58', result: 'timeout', passed: 0, total },
    { id: 's3', at: '11 Dec 21:14', result: 'accepted', passed: total, total },
    { id: 's4', at: '11 Dec 20:47', result: 'compile-error', passed: 0, total },
  ]
}

export async function getQuestion(paperId: string, qid: string): Promise<QuestionDetail | null> {
  const paper = getPaper(paperId)
  if (!paper) return null

  const number = parseQuestionId(qid)
  if (number === null) return null

  const index = number - 1
  if (index < 0 || index >= paper.questions.length) return null

  const question = paper.questions[index]
  const content = CONTENT[`${paper.id}:${qid}`] ?? buildFallbackContent(paper, question.title)
  const testCases: TestCase[] = content.testCases.map(([label, input, expected], caseIndex) => ({
    id: `${qid}-t${caseIndex + 1}`,
    label,
    input,
    expected,
  }))
  const hiddenCount = 2
  const total = testCases.length + hiddenCount

  return {
    id: qid,
    number,
    paperId: paper.id,
    paperTitle: paper.title,
    language: paper.language,
    title: question.title,
    marks: question.marks,
    statement: content.statement,
    inputFormat: content.inputFormat,
    outputFormat: content.outputFormat,
    sample: content.sample,
    testCases,
    hiddenCount,
    submissions: buildSubmissions(total),
  }
}
