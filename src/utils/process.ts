import { spawn } from 'node:child_process';

export interface RunCommandOptions {
  cwd?: string;
  timeoutMs?: number;
  maxStderrChars?: number;
  maxStdoutChars?: number;
}

export interface RunCommandResult {
  stdout: string;
  stderr: string;
  exitCode: number;
}

export class CommandError extends Error {
  readonly command: string;
  readonly exitCode: number | null;
  readonly stderrTail: string;

  constructor(command: string, exitCode: number | null, stderrTail: string, message?: string) {
    super(message ?? `${command} exited with code ${exitCode ?? 'null'}: ${stderrTail.slice(-1200)}`);
    this.name = 'CommandError';
    this.command = command;
    this.exitCode = exitCode;
    this.stderrTail = stderrTail;
  }
}

/**
 * Run a trusted executable with an argument array (never a shell). User input
 * must never be passed as raw FFmpeg arguments; callers build args from
 * validated metadata only.
 */
export function runCommand(
  command: string,
  args: readonly string[],
  options: RunCommandOptions = {},
): Promise<RunCommandResult> {
  const maxStderr = options.maxStderrChars ?? 64 * 1024;
  const maxStdout = options.maxStdoutChars ?? 2 * 1024 * 1024;
  return new Promise((resolve, reject) => {
    const child = spawn(command, [...args], {
      cwd: options.cwd,
      shell: false,
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    let settled = false;
    let timedOut = false;
    const timer =
      options.timeoutMs && options.timeoutMs > 0
        ? setTimeout(() => {
            timedOut = true;
            child.kill('SIGKILL');
          }, options.timeoutMs)
        : null;
    timer?.unref?.();

    const finish = (fn: () => void): void => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      fn();
    };

    child.stdout?.on('data', (chunk: Buffer) => {
      stdout += chunk.toString('utf8');
      if (stdout.length > maxStdout) stdout = stdout.slice(-maxStdout);
    });
    child.stderr?.on('data', (chunk: Buffer) => {
      stderr += chunk.toString('utf8');
      if (stderr.length > maxStderr) stderr = stderr.slice(-maxStderr);
    });
    child.on('error', (error) => {
      finish(() => reject(new CommandError(command, null, stderr, `Failed to start ${command}: ${error.message}`)));
    });
    child.on('close', (code) => {
      if (timedOut) {
        finish(() =>
          reject(new CommandError(command, code, stderr, `${command} timed out after ${options.timeoutMs} ms`)),
        );
        return;
      }
      if (code === 0) {
        finish(() => resolve({ stdout, stderr, exitCode: 0 }));
      } else {
        finish(() => reject(new CommandError(command, code, stderr)));
      }
    });
  });
}
