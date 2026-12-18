import { spawn } from 'child_process';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';
import crypto from 'crypto';

const START_MARKER = '===TEST_RESULTS_START===';
const END_MARKER = '===TEST_RESULTS_END===';
const LOCAL_TIMEOUT_MS = 5000;
const REMOTE_TIMEOUT_MS = 15000;

const WANDBOX_COMPILERS = {
  python: 'cpython-3.14.10',
  javascript: 'nodejs-20.17.0',
  java: 'openjdk-jdk-21+35',
  cpp: 'gcc-13.2.0',
  c: 'gcc-13.2.0-c'
};

export const SUPPORTED_LANGUAGE_IDS = ['python', 'javascript', 'java', 'cpp', 'c'];

function parseTestCaseArgs(problem, rawInput) {
  const parsed = JSON.parse(rawInput);
  if (problem.params && problem.params.length > 1) {
    return Array.isArray(parsed) ? parsed : [parsed];
  }
  return [parsed];
}

function escapeCString(str) {
  return String(str)
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r')
    .replace(/\t/g, '\\t');
}

function escapeJsonInCode(str) {
  return String(str)
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r')
    .replace(/\t/g, '\\t');
}

// ---------------- HARNESS BUILDERS ----------------

function buildPythonHarness(code, problem, testCases) {
  const argsList = testCases.map((tc) => parseTestCaseArgs(problem, tc.input));
  const funcName = problem.functionName;
  const altName = problem.methodName || funcName;

  return `
import sys
import json

# --- STUDENT CODE BEGIN ---
${code}
# --- STUDENT CODE END ---

test_cases_args = ${JSON.stringify(argsList)}
func_name = ${JSON.stringify(funcName)}
alt_name = ${JSON.stringify(altName)}

results = []

for args in test_cases_args:
    try:
        fn = globals().get(func_name) or globals().get(alt_name)
        if fn is None or not callable(fn):
            results.append({"success": False, "error": f"Function '{func_name}' is not defined."})
            continue

        call_args = json.loads(json.dumps(args))
        res = fn(*call_args)

        if isinstance(res, bool):
            out_str = "True" if res else "False"
        elif isinstance(res, dict):
            out_str = json.dumps(res, sort_keys=True)
        elif isinstance(res, (list, tuple)):
            out_str = json.dumps(res)
        elif res is None:
            out_str = "None"
        else:
            out_str = str(res)

        results.append({"success": True, "output": out_str})
    except Exception as e:
        results.append({"success": False, "error": f"{type(e).__name__}: {str(e)}"})

print(${JSON.stringify(START_MARKER)})
print(json.dumps(results))
print(${JSON.stringify(END_MARKER)})
`;
}

function buildJavaScriptHarness(code, problem, testCases) {
  const argsList = testCases.map((tc) => parseTestCaseArgs(problem, tc.input));
  const primaryName = problem.methodName || problem.functionName;
  const altName = problem.functionName;

  return `
// --- STUDENT CODE BEGIN ---
${code}
// --- STUDENT CODE END ---

const __testCasesArgs = ${JSON.stringify(argsList)};
const __results = [];

function __resolveFn() {
  if (typeof ${primaryName} === 'function') return ${primaryName};
  if (typeof ${altName} === 'function') return ${altName};
  return null;
}

for (const args of __testCasesArgs) {
  try {
    const fn = __resolveFn();
    if (!fn) {
      __results.push({ success: false, error: "Function '${primaryName}' is not defined." });
      continue;
    }
    const callArgs = JSON.parse(JSON.stringify(args));
    const res = fn(...callArgs);

    let outStr;
    if (typeof res === 'boolean') {
      outStr = res ? 'True' : 'False';
    } else if (res === undefined || res === null) {
      outStr = 'None';
    } else if (Array.isArray(res) || typeof res === 'object') {
      outStr = JSON.stringify(res);
    } else {
      outStr = String(res);
    }

    __results.push({ success: true, output: outStr });
  } catch (err) {
    __results.push({ success: false, error: (err && err.message) ? err.message : String(err) });
  }
}

console.log(${JSON.stringify(START_MARKER)});
console.log(JSON.stringify(__results));
console.log(${JSON.stringify(END_MARKER)});
`;
}

function buildJavaHarness(code, problem, testCases) {
  // Hoist user import lines above class declarations and normalize public class Solution
  const importLines = new Set(['import java.util.*;']);
  const bodyLines = [];
  for (const line of code.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (/^import\s+[\w.*]+;\s*$/.test(trimmed)) {
      importLines.add(trimmed);
    } else {
      bodyLines.push(line);
    }
  }

  let normalizedCode = bodyLines.join('\n').replace(/\bpublic\s+class\s+Solution\b/g, 'class Solution');
  const methodName = problem.methodName;

  const caseBlocks = testCases.map((tc, idx) => {
    const args = parseTestCaseArgs(problem, tc.input);
    const argDecls = [];
    const callArgs = [];

    problem.params.forEach((param, pIdx) => {
      const val = args[pIdx];
      const varName = `arg_${idx}_${pIdx}`;
      if (param.type === 'int[]') {
        argDecls.push(`int[] ${varName} = new int[]{${val.join(', ')}};`);
      } else if (param.type === 'int') {
        argDecls.push(`int ${varName} = ${Number(val)};`);
      } else if (param.type === 'string') {
        argDecls.push(`String ${varName} = "${escapeCString(val)}";`);
      }
      callArgs.push(varName);
    });

    let callExpr;
    if (problem.returnType === 'int[]') {
      callExpr = `
        int[] res = sol.${methodName}(${callArgs.join(', ')});
        outStr = res == null ? "None" : __arrToJson(res);
      `;
    } else if (problem.returnType === 'boolean') {
      callExpr = `
        boolean res = sol.${methodName}(${callArgs.join(', ')});
        outStr = res ? "True" : "False";
      `;
    } else if (problem.returnType === 'int') {
      callExpr = `
        int res = sol.${methodName}(${callArgs.join(', ')});
        outStr = String.valueOf(res);
      `;
    } else if (problem.returnType === 'int[][]') {
      callExpr = `
        List<List<Integer>> res = sol.${methodName}(${callArgs.join(', ')});
        outStr = res == null ? "None" : __nestedListToJson(res);
      `;
    }

    return `
      try {
        Solution sol = new Solution();
        ${argDecls.join('\n        ')}
        String outStr;
        ${callExpr}
        resultsJson.append("{\\"success\\":true,\\"output\\":\\"").append(__escapeJson(outStr)).append("\\"}");
      } catch (Throwable t) {
        String msg = t.getClass().getSimpleName() + (t.getMessage() != null ? ": " + t.getMessage() : "");
        resultsJson.append("{\\"success\\":false,\\"error\\":\\"").append(__escapeJson(msg)).append("\\"}");
      }
      ${idx < testCases.length - 1 ? 'resultsJson.append(",");' : ''}
    `;
  }).join('\n');

  return `
${Array.from(importLines).join('\n')}

${normalizedCode}

class Main {
  private static String __escapeJson(String s) {
    if (s == null) return "";
    return s.replace("\\\\", "\\\\\\\\")
            .replace("\\"", "\\\\\\"")
            .replace("\\n", "\\\\n")
            .replace("\\r", "\\\\r")
            .replace("\\t", "\\\\t");
  }

  private static String __arrToJson(int[] arr) {
    StringBuilder sb = new StringBuilder("[");
    for (int i = 0; i < arr.length; i++) {
      if (i > 0) sb.append(",");
      sb.append(arr[i]);
    }
    sb.append("]");
    return sb.toString();
  }

  private static String __nestedListToJson(List<List<Integer>> list) {
    StringBuilder sb = new StringBuilder("[");
    for (int i = 0; i < list.size(); i++) {
      if (i > 0) sb.append(",");
      List<Integer> row = list.get(i);
      sb.append("[");
      if (row != null) {
        for (int j = 0; j < row.size(); j++) {
          if (j > 0) sb.append(",");
          sb.append(row.get(j));
        }
      }
      sb.append("]");
    }
    sb.append("]");
    return sb.toString();
  }

  public static void main(String[] args) {
    StringBuilder resultsJson = new StringBuilder("[");
    ${caseBlocks}
    resultsJson.append("]");
    System.out.println();
    System.out.println("${START_MARKER}");
    System.out.println(resultsJson.toString());
    System.out.println("${END_MARKER}");
  }
}
`;
}

function buildCppHarness(code, problem, testCases) {
  const methodName = problem.methodName;

  const caseBlocks = testCases.map((tc, idx) => {
    const args = parseTestCaseArgs(problem, tc.input);
    const argDecls = [];
    const callArgs = [];

    problem.params.forEach((param, pIdx) => {
      const val = args[pIdx];
      const varName = `arg_${idx}_${pIdx}`;
      if (param.type === 'int[]') {
        argDecls.push(`vector<int> ${varName} = {${val.join(', ')}};`);
      } else if (param.type === 'int') {
        argDecls.push(`int ${varName} = ${Number(val)};`);
      } else if (param.type === 'string') {
        argDecls.push(`string ${varName} = "${escapeCString(val)}";`);
      }
      callArgs.push(varName);
    });

    let callExpr;
    if (problem.returnType === 'int[]') {
      callExpr = `
        vector<int> res = sol.${methodName}(${callArgs.join(', ')});
        outStr = __vecToJson(res);
      `;
    } else if (problem.returnType === 'boolean') {
      callExpr = `
        bool res = sol.${methodName}(${callArgs.join(', ')});
        outStr = res ? "True" : "False";
      `;
    } else if (problem.returnType === 'int') {
      callExpr = `
        int res = sol.${methodName}(${callArgs.join(', ')});
        outStr = to_string(res);
      `;
    } else if (problem.returnType === 'int[][]') {
      callExpr = `
        vector<vector<int>> res = sol.${methodName}(${callArgs.join(', ')});
        outStr = __matToJson(res);
      `;
    }

    return `
      try {
        Solution sol;
        ${argDecls.join('\n        ')}
        string outStr;
        ${callExpr}
        results << "{\\"success\\":true,\\"output\\":\\"" << __escapeJson(outStr) << "\\"}";
      } catch (const exception& e) {
        results << "{\\"success\\":false,\\"error\\":\\"" << __escapeJson(e.what()) << "\\"}";
      } catch (...) {
        results << "{\\"success\\":false,\\"error\\":\\"Unknown runtime exception\\"}";
      }
      ${idx < testCases.length - 1 ? 'results << ",";' : ''}
    `;
  }).join('\n');

  return `
#include <iostream>
#include <vector>
#include <string>
#include <algorithm>
#include <unordered_map>
#include <unordered_set>
#include <map>
#include <set>
#include <climits>
#include <cmath>
#include <sstream>
using namespace std;

// --- STUDENT CODE BEGIN ---
${code}
// --- STUDENT CODE END ---

static string __escapeJson(const string& s) {
  string out;
  for (char c : s) {
    if (c == '\\\\') out += "\\\\\\\\";
    else if (c == '"') out += "\\\\\\"";
    else if (c == '\\n') out += "\\\\n";
    else if (c == '\\r') out += "\\\\r";
    else if (c == '\\t') out += "\\\\t";
    else out += c;
  }
  return out;
}

static string __vecToJson(const vector<int>& v) {
  string s = "[";
  for (size_t i = 0; i < v.size(); i++) {
    if (i > 0) s += ",";
    s += to_string(v[i]);
  }
  s += "]";
  return s;
}

static string __matToJson(const vector<vector<int>>& m) {
  string s = "[";
  for (size_t i = 0; i < m.size(); i++) {
    if (i > 0) s += ",";
    s += __vecToJson(m[i]);
  }
  s += "]";
  return s;
}

int main() {
  ostringstream results;
  results << "[";
  ${caseBlocks}
  results << "]";
  cout << "\\n${START_MARKER}\\n" << results.str() << "\\n${END_MARKER}\\n";
  return 0;
}
`;
}

function buildCHarness(code, problem, testCases) {
  const methodName = problem.methodName;

  const caseBlocks = testCases.map((tc, idx) => {
    const args = parseTestCaseArgs(problem, tc.input);
    const argDecls = [];
    const callArgs = [];

    problem.params.forEach((param, pIdx) => {
      const val = args[pIdx];
      const varName = `arg_${idx}_${pIdx}`;
      if (param.type === 'int[]') {
        const sizeName = `${varName}_size`;
        if (val.length === 0) {
          argDecls.push(`int* ${varName} = NULL; int ${sizeName} = 0;`);
        } else {
          argDecls.push(`int ${varName}[] = {${val.join(', ')}}; int ${sizeName} = ${val.length};`);
        }
        callArgs.push(varName, sizeName);
      } else if (param.type === 'int') {
        argDecls.push(`int ${varName} = ${Number(val)};`);
        callArgs.push(varName);
      } else if (param.type === 'string') {
        argDecls.push(`char ${varName}[] = "${escapeCString(val)}";`);
        callArgs.push(varName);
      }
    });

    let callBlock;
    if (problem.returnType === 'int[]') {
      callBlock = `
        int retSize_${idx} = 0;
        int* res_${idx} = ${methodName}(${callArgs.join(', ')}, &retSize_${idx});
        printf("{\\"success\\":true,\\"output\\":\\"");
        if (res_${idx} == NULL) {
          printf("None");
        } else {
          printf("[");
          for (int i = 0; i < retSize_${idx}; i++) {
            if (i > 0) printf(",");
            printf("%d", res_${idx}[i]);
          }
          printf("]");
        }
        printf("\\"}");
      `;
    } else if (problem.returnType === 'boolean') {
      callBlock = `
        bool res_${idx} = ${methodName}(${callArgs.join(', ')});
        printf("{\\"success\\":true,\\"output\\":\\"%s\\"}", res_${idx} ? "True" : "False");
      `;
    } else if (problem.returnType === 'int') {
      callBlock = `
        int res_${idx} = ${methodName}(${callArgs.join(', ')});
        printf("{\\"success\\":true,\\"output\\":\\"%d\\"}", res_${idx});
      `;
    } else if (problem.returnType === 'int[][]') {
      callBlock = `
        int retSize_${idx} = 0;
        int* colSizes_${idx} = NULL;
        int** res_${idx} = ${methodName}(${callArgs.join(', ')}, &retSize_${idx}, &colSizes_${idx});
        printf("{\\"success\\":true,\\"output\\":\\"");
        if (res_${idx} == NULL && retSize_${idx} == 0) {
          printf("[]");
        } else if (res_${idx} == NULL) {
          printf("None");
        } else {
          printf("[");
          for (int i = 0; i < retSize_${idx}; i++) {
            if (i > 0) printf(",");
            printf("[");
            int cols = colSizes_${idx} ? colSizes_${idx}[i] : 0;
            for (int j = 0; j < cols; j++) {
              if (j > 0) printf(",");
              printf("%d", res_${idx}[i][j]);
            }
            printf("]");
          }
          printf("]");
        }
        printf("\\"}");
      `;
    }

    return `
      {
        ${argDecls.join('\n        ')}
        ${callBlock}
      }
      ${idx < testCases.length - 1 ? 'printf(",");' : ''}
    `;
  }).join('\n');

  return `
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdbool.h>
#include <ctype.h>
#include <limits.h>
#include <math.h>

// --- STUDENT CODE BEGIN ---
${code}
// --- STUDENT CODE END ---

int main(void) {
  printf("\\n${START_MARKER}\\n[");
  ${caseBlocks}
  printf("]\\n${END_MARKER}\\n");
  return 0;
}
`;
}

// ---------------- PROCESS & WANDBOX EXECUTION ----------------

function runProcess(cmd, args, options = {}) {
  return new Promise((resolve) => {
    let stdout = '';
    let stderr = '';
    let settled = false;

    const child = spawn(cmd, args, {
      cwd: options.cwd,
      timeout: options.timeout || LOCAL_TIMEOUT_MS,
      windowsHide: true
    });

    child.stdout?.on('data', (chunk) => {
      if (stdout.length < 1024 * 1024) stdout += chunk.toString();
    });

    child.stderr?.on('data', (chunk) => {
      if (stderr.length < 1024 * 1024) stderr += chunk.toString();
    });

    child.on('error', (err) => {
      if (settled) return;
      settled = true;
      resolve({ spawnError: err, stdout, stderr, exitCode: -1 });
    });

    child.on('close', (code, signal) => {
      if (settled) return;
      settled = true;
      resolve({ spawnError: null, stdout, stderr, exitCode: code, signal });
    });
  });
}

async function runViaWandbox(language, sourceCode) {
  const compiler = WANDBOX_COMPILERS[language];
  if (!compiler) {
    return { error: `Unsupported compiler for ${language}`, stdout: '', stderr: '' };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REMOTE_TIMEOUT_MS);

  try {
    const response = await fetch('https://wandbox.org/api/compile.json', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        compiler,
        code: sourceCode
      }),
      signal: controller.signal
    });

    if (!response.ok) {
      return {
        error: `Compiler service returned HTTP ${response.status}`,
        stdout: '',
        stderr: ''
      };
    }

    const data = await response.json();
    const compileErr = (data.compiler_error || data.compiler_message || '').trim();
    const runtimeErr = (data.program_error || '').trim();
    const stdout = data.program_output || '';

    if (compileErr && !stdout.includes(START_MARKER)) {
      return { error: compileErr, stdout, stderr: compileErr };
    }

    if (data.status && data.status !== '0' && !stdout.includes(START_MARKER)) {
      return {
        error: runtimeErr || compileErr || `Execution exited with status ${data.status}${data.signal ? ` (${data.signal})` : ''}`,
        stdout,
        stderr: runtimeErr
      };
    }

    return { error: null, stdout, stderr: runtimeErr };
  } catch (err) {
    return {
      error: err.name === 'AbortError' ? 'Compiler request timed out.' : `Compiler execution failed: ${err.message}`,
      stdout: '',
      stderr: ''
    };
  } finally {
    clearTimeout(timer);
  }
}

async function runLocallyOrFallback(language, sourceCode) {
  const tmpDir = path.join(os.tmpdir(), `dsa_run_${crypto.randomUUID()}`);
  await fs.mkdir(tmpDir, { recursive: true });

  try {
    if (language === 'python') {
      const pyFile = path.join(tmpDir, 'solution.py');
      await fs.writeFile(pyFile, sourceCode, 'utf8');

      const cmds = process.platform === 'win32' ? ['python', 'python3'] : ['python3', 'python'];
      for (const cmd of cmds) {
        const res = await runProcess(cmd, [pyFile], { cwd: tmpDir });
        if (!res.spawnError) {
          if (res.signal === 'SIGTERM') return { error: 'Time Limit Exceeded (5s)', stdout: res.stdout, stderr: res.stderr };
          return { error: null, stdout: res.stdout, stderr: res.stderr, exitCode: res.exitCode };
        }
      }
      return await runViaWandbox('python', sourceCode);
    }

    if (language === 'javascript') {
      const jsFile = path.join(tmpDir, 'solution.js');
      await fs.writeFile(jsFile, sourceCode, 'utf8');
      const res = await runProcess('node', [jsFile], { cwd: tmpDir });
      if (!res.spawnError) {
        if (res.signal === 'SIGTERM') return { error: 'Time Limit Exceeded (5s)', stdout: res.stdout, stderr: res.stderr };
        return { error: null, stdout: res.stdout, stderr: res.stderr, exitCode: res.exitCode };
      }
      return await runViaWandbox('javascript', sourceCode);
    }

    if (language === 'java') {
      const javaFile = path.join(tmpDir, 'Main.java');
      await fs.writeFile(javaFile, sourceCode, 'utf8');
      const compileRes = await runProcess('javac', ['Main.java'], { cwd: tmpDir, timeout: 10000 });
      if (compileRes.spawnError) {
        return await runViaWandbox('java', sourceCode);
      }
      if (compileRes.exitCode !== 0) {
        return { error: (compileRes.stderr || compileRes.stdout || 'Java compilation failed.').trim(), stdout: '', stderr: compileRes.stderr };
      }
      const runRes = await runProcess('java', ['-cp', tmpDir, 'Main'], { cwd: tmpDir });
      if (runRes.spawnError) {
        return await runViaWandbox('java', sourceCode);
      }
      if (runRes.signal === 'SIGTERM') return { error: 'Time Limit Exceeded (5s)', stdout: runRes.stdout, stderr: runRes.stderr };
      return { error: null, stdout: runRes.stdout, stderr: runRes.stderr, exitCode: runRes.exitCode };
    }

    if (language === 'cpp') {
      const cppFile = path.join(tmpDir, 'main.cpp');
      const binFile = path.join(tmpDir, process.platform === 'win32' ? 'main.exe' : 'main');
      await fs.writeFile(cppFile, sourceCode, 'utf8');
      const compileRes = await runProcess('g++', ['-std=c++17', '-O2', cppFile, '-o', binFile], { cwd: tmpDir, timeout: 10000 });
      if (compileRes.spawnError) {
        return await runViaWandbox('cpp', sourceCode);
      }
      if (compileRes.exitCode !== 0) {
        return { error: (compileRes.stderr || compileRes.stdout || 'C++ compilation failed.').trim(), stdout: '', stderr: compileRes.stderr };
      }
      const runRes = await runProcess(binFile, [], { cwd: tmpDir });
      if (runRes.signal === 'SIGTERM') return { error: 'Time Limit Exceeded (5s)', stdout: runRes.stdout, stderr: runRes.stderr };
      return { error: null, stdout: runRes.stdout, stderr: runRes.stderr, exitCode: runRes.exitCode };
    }

    if (language === 'c') {
      const cFile = path.join(tmpDir, 'main.c');
      const binFile = path.join(tmpDir, process.platform === 'win32' ? 'main.exe' : 'main');
      await fs.writeFile(cFile, sourceCode, 'utf8');
      const compileRes = await runProcess('gcc', ['-std=c11', '-O2', cFile, '-o', binFile, '-lm'], { cwd: tmpDir, timeout: 10000 });
      if (compileRes.spawnError) {
        return await runViaWandbox('c', sourceCode);
      }
      if (compileRes.exitCode !== 0) {
        return { error: (compileRes.stderr || compileRes.stdout || 'C compilation failed.').trim(), stdout: '', stderr: compileRes.stderr };
      }
      const runRes = await runProcess(binFile, [], { cwd: tmpDir });
      if (runRes.signal === 'SIGTERM') return { error: 'Time Limit Exceeded (5s)', stdout: runRes.stdout, stderr: runRes.stderr };
      return { error: null, stdout: runRes.stdout, stderr: runRes.stderr, exitCode: runRes.exitCode };
    }

    return { error: `Unsupported language: ${language}`, stdout: '', stderr: '' };
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
  }
}

// ---------------- OUTPUT COMPARISON ----------------

function normalizeValue(val) {
  const s = String(val ?? '').trim();
  if (s === 'true' || s === 'True') return 'True';
  if (s === 'false' || s === 'False') return 'False';
  return s;
}

function outputsMatch(expected, actual) {
  const normExp = normalizeValue(expected);
  const normAct = normalizeValue(actual);

  if (normExp === normAct) return true;

  try {
    const expParsed = JSON.parse(normExp);
    const actParsed = JSON.parse(normAct);
    return JSON.stringify(expParsed) === JSON.stringify(actParsed);
  } catch {
    return false;
  }
}

// ---------------- PUBLIC SERVICE ENTRYPOINT ----------------

export const executeCode = async (code, problem, testCases, language = 'python') => {
  const startTime = Date.now();
  const lang = SUPPORTED_LANGUAGE_IDS.includes(language) ? language : 'python';

  const makeFailure = (errorMessage) => ({
    testResults: testCases.map((tc) => ({
      id: tc.id,
      input: tc.input,
      expected: tc.expected,
      actual: 'Execution Error',
      passed: false,
      error: errorMessage
    })),
    passedCount: 0,
    totalCount: testCases.length,
    executionTimeMs: Date.now() - startTime,
    error: errorMessage
  });

  if (!code || !String(code).trim()) {
    return makeFailure('Source code cannot be empty.');
  }

  let sourceCode;
  try {
    if (lang === 'python') sourceCode = buildPythonHarness(code, problem, testCases);
    else if (lang === 'javascript') sourceCode = buildJavaScriptHarness(code, problem, testCases);
    else if (lang === 'java') sourceCode = buildJavaHarness(code, problem, testCases);
    else if (lang === 'cpp') sourceCode = buildCppHarness(code, problem, testCases);
    else if (lang === 'c') sourceCode = buildCHarness(code, problem, testCases);
  } catch (err) {
    return makeFailure(`Failed to prepare test harness: ${err.message}`);
  }

  const execRes = await runLocallyOrFallback(lang, sourceCode);
  const elapsed = Date.now() - startTime;

  if (execRes.error) {
    return {
      testResults: testCases.map((tc) => ({
        id: tc.id,
        input: tc.input,
        expected: tc.expected,
        actual: 'Compile / Runtime Error',
        passed: false,
        error: execRes.error
      })),
      passedCount: 0,
      totalCount: testCases.length,
      executionTimeMs: elapsed,
      error: execRes.error
    };
  }

  const { stdout, stderr } = execRes;
  if (stderr && !stdout.includes(START_MARKER)) {
    return {
      testResults: testCases.map((tc) => ({
        id: tc.id,
        input: tc.input,
        expected: tc.expected,
        actual: 'Syntax/Runtime Error',
        passed: false,
        error: stderr.trim()
      })),
      passedCount: 0,
      totalCount: testCases.length,
      executionTimeMs: elapsed,
      error: stderr.trim()
    };
  }

  try {
    const startIdx = stdout.indexOf(START_MARKER);
    const endIdx = stdout.indexOf(END_MARKER);
    if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) {
      throw new Error(stderr?.trim() || 'Program terminated before producing test results.');
    }

    const jsonStr = stdout.substring(startIdx + START_MARKER.length, endIdx).trim();
    const rawResults = JSON.parse(jsonStr);

    let passedCount = 0;
    const processedTestResults = testCases.map((tc, idx) => {
      const raw = rawResults[idx] || { success: false, error: 'No output' };
      const actualOutput = raw.success ? String(raw.output ?? '') : (raw.error || 'Runtime Error');
      const passed = raw.success && outputsMatch(tc.expected, actualOutput);
      if (passed) passedCount++;

      return {
        id: tc.id,
        input: tc.input,
        expected: tc.expected,
        actual: actualOutput,
        passed,
        error: raw.success ? null : raw.error
      };
    });

    return {
      testResults: processedTestResults,
      passedCount,
      totalCount: testCases.length,
      executionTimeMs: elapsed,
      error: null
    };
  } catch (err) {
    return {
      testResults: testCases.map((tc) => ({
        id: tc.id,
        input: tc.input,
        expected: tc.expected,
        actual: 'Output Parsing Error',
        passed: false,
        error: stderr?.trim() || err.message
      })),
      passedCount: 0,
      totalCount: testCases.length,
      executionTimeMs: elapsed,
      error: stderr?.trim() || err.message
    };
  }
};
