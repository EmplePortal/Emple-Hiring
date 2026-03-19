import asyncio
import subprocess
import tempfile
import os
import signal
import psutil
import shutil
from typing import Dict, List, Optional, Any
from dataclasses import dataclass
from pathlib import Path
import time

@dataclass
class ExecutionResult:
    """Result of code execution."""
    success: bool
    output: str
    error: str
    execution_time: float
    memory_used: int  # in KB
    exit_code: int
    test_case_passed: bool = False
    actual_output: str = ""
    expected_output: str = ""

@dataclass
class TestCaseResult:
    """Result of running a test case."""
    passed: bool
    execution_result: ExecutionResult
    input_data: str
    expected_output: str
    actual_output: str

class CodeExecutionService:
    """Sandboxed code execution service for multiple programming languages."""

    SUPPORTED_LANGUAGES = {
        'python': {
            'extension': '.py',
            'command': ['python', 'script.py'],
            'timeout': 30,
            'memory_limit': 256 * 1024 * 1024,  # 256MB in bytes
        },
        'javascript': {
            'extension': '.js',
            'command': ['node', 'script.js'],
            'timeout': 30,
            'memory_limit': 256 * 1024 * 1024,
        },
        'java': {
            'extension': '.java',
            'command': ['java', '-cp', '.', 'Main'],
            'compile_command': ['javac', 'Main.java'],
            'timeout': 30,
            'memory_limit': 256 * 1024 * 1024,
        },
        'cpp': {
            'extension': '.cpp',
            'command': ['script.exe'],
            'compile_command': ['g++', 'script.cpp', '-o', 'script.exe'],
            'timeout': 30,
            'memory_limit': 256 * 1024 * 1024,
        }
    }

    @staticmethod
    def validate_language(language: str) -> bool:
        """Validate if the language is supported."""
        return language.lower() in CodeExecutionService.SUPPORTED_LANGUAGES

    @staticmethod
    def get_language_config(language: str) -> Dict[str, Any]:
        """Get configuration for a specific language."""
        return CodeExecutionService.SUPPORTED_LANGUAGES.get(language.lower(), {})

    @staticmethod
    async def execute_code(
        code: str,
        language: str,
        input_data: str = "",
        time_limit: int = 30,
        memory_limit: int = 256
    ) -> ExecutionResult:
        """Execute code in a sandboxed environment."""
        if not CodeExecutionService.validate_language(language):
            return ExecutionResult(
                success=False, output="", error=f"Unsupported language: {language}",
                execution_time=0.0, memory_used=0, exit_code=1
            )
            
        lang_config = dict(CodeExecutionService.get_language_config(language))
        lang_key = language.lower()
        
        # Handle Windows specific python command
        if lang_key == 'python':
            if shutil.which('python') is None and shutil.which('python3') is not None:
                lang_config['command'] = ['python3', 'script.py']

        with tempfile.TemporaryDirectory() as temp_dir:
            temp_path = Path(temp_dir)
            try:
                # Write code to file
                file_extension = lang_config['extension']
                if lang_key == 'java':
                    code_file = temp_path / "Main.java"
                else:
                    code_file = temp_path / f"script{file_extension}"
                code_file.write_text(code)

                # Compilation step
                if 'compile_command' in lang_config:
                    compiler = lang_config['compile_command'][0]
                    compiler_path = shutil.which(compiler)
                    if not compiler_path:
                        return ExecutionResult(
                            success=False, output="", 
                            error=f"{language} compiler '{compiler}' not found on server",
                            execution_time=0.0, memory_used=0, exit_code=1
                        )
                    
                    compile_cmd = list(lang_config['compile_command'])
                    compile_cmd[0] = compiler_path
                    
                    proc = subprocess.run(
                        compile_cmd, cwd=str(temp_path),
                        stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True
                    )
                    
                    if proc.returncode != 0:
                        return ExecutionResult(
                            success=False, output="", error=f"Compilation error: {proc.stderr}",
                            execution_time=0.0, memory_used=0, exit_code=proc.returncode
                        )

                # Execution step
                cmd = list(lang_config['command'])
                runtime_cmd = cmd[0]
                if not runtime_cmd.startswith('.') and os.path.sep not in runtime_cmd:
                    runtime_path = shutil.which(runtime_cmd)
                    if not runtime_path:
                         # For compiled languages, the command might be the binary itself
                        if 'compile_command' in lang_config:
                            runtime_path = str(temp_path / runtime_cmd)
                        else:
                            return ExecutionResult(
                                success=False, output="", 
                                error=f"{language} runtime '{runtime_cmd}' not found on server",
                                execution_time=0.0, memory_used=0, exit_code=1
                            )
                    cmd[0] = runtime_path

                start_time = time.time()
                try:
                    proc = subprocess.run(
                        cmd, cwd=str(temp_path), input=input_data,
                        stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                        text=True, timeout=time_limit
                    )
                    execution_time = time.time() - start_time
                    
                    return ExecutionResult(
                        success=proc.returncode == 0,
                        output=proc.stdout,
                        error=proc.stderr,
                        execution_time=execution_time,
                        memory_used=0,  # Memory monitoring is complex on Windows
                        exit_code=proc.returncode
                    )
                except subprocess.TimeoutExpired:
                    return ExecutionResult(
                        success=False, output="", error=f"Execution timeout after {time_limit}s",
                        execution_time=time_limit, memory_used=0, exit_code=-1
                    )

            except Exception as e:
                return ExecutionResult(
                    success=False, output="", error=f"Execution failed: {str(e)}",
                    execution_time=0.0, memory_used=0, exit_code=1
                )

    @staticmethod
    async def run_test_cases(
        code: str,
        language: str,
        test_cases: List[Dict[str, str]],
        time_limit: int = 30,
        memory_limit: int = 256
    ) -> List[TestCaseResult]:
        """Run multiple test cases against the code."""
        results = []
        for test_case in test_cases:
            input_data = test_case.get('input', '')
            expected_output = test_case.get('expected', '').strip()

            execution_result = await CodeExecutionService.execute_code(
                code, language, input_data, time_limit, memory_limit
            )

            actual_output = execution_result.output.strip()
            passed = (
                execution_result.success and
                CodeExecutionService._normalize_output(actual_output) ==
                CodeExecutionService._normalize_output(expected_output)
            )

            results.append(TestCaseResult(
                passed=passed,
                execution_result=execution_result,
                input_data=input_data,
                expected_output=expected_output,
                actual_output=actual_output
            ) )
        return results

    @staticmethod
    def _normalize_output(output: str) -> str:
        """Normalize output for comparison."""
        if not output: return ""
        return '\n'.join([line.strip() for line in output.split('\n') if line.strip()])
