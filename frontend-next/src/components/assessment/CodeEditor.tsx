'use client';

import React, { useRef, useState, useEffect } from 'react';
import Editor, { Monaco } from '@monaco-editor/react';
import { api } from '@/services/api';
import { 
  Play, 
  RotateCcw, 
  Code2, 
  ChevronDown, 
  AlertCircle,
  CheckCircle2,
  Terminal,
  Clock,
  Cpu
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

interface CodeEditorProps {
  initialCode?: string;
  language?: string;
  readOnly?: boolean;
  height?: string | number;
  onCodeChange?: (code: string) => void;
  onLanguageChange?: (language: string) => void;
  showExecute?: boolean;
  testCases?: Array<{ input: string; expected: string }>;
  onExecutionResult?: (result: any) => void;
}

const SUPPORTED_LANGUAGES = [
  { value: 'python', label: 'Python' },
  { value: 'javascript', label: 'JavaScript' },
  { value: 'java', label: 'Java' },
  { value: 'cpp', label: 'C++' },
];

const DEFAULT_CODE = {
  python: `# Python solution\ndef solution():\n    # Write your code here\n    pass\n\nif __name__ == "__main__":\n    solution()`,
  javascript: `// JavaScript solution\nfunction solution() {\n    // Write your code here\n}\n\nsolution();`,
  java: `public class Main {\n    public static void main(String[] args) {\n        // Write your code here\n        System.out.println("Hello, World!");\n    }\n}`,
  cpp: `#include <iostream>\nusing namespace std;\n\nint main() {\n    // Write your code here\n    cout << "Hello, World!" << endl;\n    return 0;\n}`
};

export default function CodeEditor({
  initialCode,
  language: initialLanguage = 'python',
  readOnly = false,
  height = 400,
  onCodeChange,
  onLanguageChange,
  showExecute = true,
  testCases = [],
  onExecutionResult
}: CodeEditorProps) {
  const [code, setCode] = useState(initialCode || DEFAULT_CODE[initialLanguage as keyof typeof DEFAULT_CODE] || '');
  const [language, setLanguage] = useState(initialLanguage);
  const [isExecuting, setIsExecuting] = useState(false);
  const [executionResult, setExecutionResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const editorRef = useRef<any>(null);

  useEffect(() => {
    if (initialCode) setCode(initialCode);
  }, [initialCode]);

  useEffect(() => {
    setLanguage(initialLanguage);
  }, [initialLanguage]);

  const handleEditorDidMount = (editor: any, monaco: Monaco) => {
    editorRef.current = editor;
  };

  const handleCodeChange = (value: string | undefined) => {
    const newCode = value || '';
    setCode(newCode);
    onCodeChange?.(newCode);
    setExecutionResult(null);
    setError(null);
  };

  const handleExecute = async () => {
    if (!code.trim()) {
      setError('Please enter some code to execute');
      return;
    }

    setIsExecuting(true);
    setError(null);
    setExecutionResult(null);

    try {
      let response;
      if (testCases.length > 0) {
        response = await api.post('/assessment/code/run-tests/', {
          code,
          language,
          test_cases: testCases
        });
      } else {
        response = await api.post('/assessment/code/execute/', {
          code,
          language
        });
      }
      setExecutionResult(response.data);
      onExecutionResult?.(response.data);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Execution failed. Service might be unavailable.');
    } finally {
      setIsExecuting(false);
    }
  };

  const handleClear = () => {
    const defaultCode = DEFAULT_CODE[language as keyof typeof DEFAULT_CODE] || '';
    setCode(defaultCode);
    setExecutionResult(null);
    setError(null);
    onCodeChange?.(defaultCode);
  };

  return (
    <Card className="border-none shadow-lg overflow-hidden">
      <CardHeader className="bg-gray-900 text-white p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Code2 className="w-5 h-5 text-indigo-400" />
            <CardTitle className="text-lg font-bold">Solution Editor</CardTitle>
          </div>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <span className="text-xs font-medium text-gray-400 uppercase tracking-wider">Language</span>
              <div className="relative">
                <select
                  value={language}
                  onChange={(e) => {
                    const newLang = e.target.value;
                    setLanguage(newLang);
                    onLanguageChange?.(newLang);
                  }}
                  disabled={readOnly}
                  className="bg-gray-800 text-sm font-bold rounded-lg px-3 py-1.5 pr-8 appearance-none focus:ring-2 focus:ring-indigo-500 outline-none border-none cursor-pointer"
                >
                  {SUPPORTED_LANGUAGES.map(lang => (
                    <option key={lang.value} value={lang.value}>{lang.label}</option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-gray-500" />
              </div>
            </div>
          </div>
        </div>
      </CardHeader>
      
      <div className="bg-[#1e1e1e] py-2">
        <Editor
          height={height}
          language={language}
          value={code}
          theme="vs-dark"
          onChange={handleCodeChange}
          onMount={handleEditorDidMount}
          options={{
            minimap: { enabled: false },
            fontSize: 14,
            lineNumbers: 'on',
            readOnly,
            scrollBeyondLastLine: false,
            automaticLayout: true,
            tabSize: language === 'python' ? 4 : 2,
            insertSpaces: true,
            wordWrap: 'on',
            padding: { top: 10, bottom: 10 }
          }}
        />
      </div>

      <CardContent className="bg-gray-50 p-4 border-t border-gray-100">
        <div className="flex items-center justify-between">
          <div className="flex space-x-3">
            {!readOnly && showExecute && (
              <Button
                variant="primary"
                onClick={handleExecute}
                loading={isExecuting}
                disabled={!code.trim()}
                className="font-bold"
              >
                <Play className="w-4 h-4 mr-2" />
                {testCases.length > 0 ? 'Run Tests' : 'Execute Code'}
              </Button>
            )}
            <Button
              variant="outline"
              onClick={handleClear}
              className="font-medium bg-white"
            >
              <RotateCcw className="w-4 h-4 mr-2" />
              Reset
            </Button>
          </div>
        </div>

        {/* Results Area */}
        {(error || executionResult) && (
          <div className="mt-6 space-y-4">
            <div className="flex items-center space-x-2 text-sm font-bold text-gray-500 uppercase tracking-widest">
              <Terminal className="w-4 h-4" />
              <span>Execution Output</span>
            </div>
            
            {error && (
              <div className="p-4 rounded-xl bg-red-50 text-red-600 border border-red-100 flex items-start space-x-3">
                <AlertCircle className="w-5 h-5 mt-0.5 flex-shrink-0" />
                <div className="text-sm font-medium whitespace-pre-wrap">{error}</div>
              </div>
            )}

            {executionResult && (
              <div className="space-y-4">
                <div className={`p-4 rounded-xl border ${executionResult.success ? 'bg-emerald-50 border-emerald-100' : 'bg-rose-50 border-rose-100'}`}>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center space-x-2">
                      {executionResult.success ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                      ) : (
                        <AlertCircle className="w-5 h-5 text-rose-500" />
                      )}
                      <span className={`font-bold ${executionResult.success ? 'text-emerald-700' : 'text-rose-700'}`}>
                        {executionResult.success ? 'Execution Successful' : 'Execution Failed'}
                      </span>
                    </div>
                    <div className="flex items-center space-x-4 text-xs font-bold text-gray-400">
                      <div className="flex items-center">
                        <Clock className="w-3.5 h-3.5 mr-1" />
                        {executionResult.execution_time?.toFixed(3)}s
                      </div>
                      <div className="flex items-center">
                        <Cpu className="w-3.5 h-3.5 mr-1" />
                        {executionResult.memory_used?.toFixed(1)}MB
                      </div>
                    </div>
                  </div>
                  
                  {executionResult.output && (
                    <pre className="bg-gray-900 text-gray-300 p-4 rounded-lg text-sm font-mono overflow-x-auto">
                      {executionResult.output}
                    </pre>
                  )}
                  
                  {executionResult.error && (
                    <pre className="mt-2 bg-rose-900/10 text-rose-600 p-4 rounded-lg text-sm font-mono overflow-x-auto border border-rose-200/50">
                      {executionResult.error}
                    </pre>
                  )}
                </div>

                {/* Test Cases Summary if available */}
                {executionResult.test_results && (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {executionResult.test_results.map((tr: any, i: number) => (
                      <div key={i} className={`p-3 rounded-lg border flex items-center justify-between ${tr.passed ? 'bg-emerald-50/50 border-emerald-100' : 'bg-rose-50/50 border-rose-100'}`}>
                        <span className="text-xs font-bold text-gray-600">Test Case {i + 1}</span>
                        <span className={`text-xs font-black uppercase ${tr.passed ? 'text-emerald-600' : 'text-rose-600'}`}>
                          {tr.passed ? 'Passed' : 'Failed'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
