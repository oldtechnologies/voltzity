/**
 * Structured diagnostic logger for Voltzity frontend UI.
 * Buffers entries and streams warnings/errors to native backend logs.
 */

export type LogLevel = 'INFO' | 'WARN' | 'ERROR' | 'DEBUG';

export type LogSink = (level: LogLevel, module: string, message: string) => void;

export interface LogEntry {
  /** Timestamp formatted ISO */
  timestamp: string;
  /** Severity level */
  level: LogLevel;
  /** Originating module or view name */
  module: string;
  /** Log message body */
  message: string;
}

class DiagnosticLogger {
  /** In-memory log buffer */
  private buffer: LogEntry[] = [];
  /** Maximum entries retained in memory */
  private maxBufferSize: number = 200;
  /** Optional custom log sink for native IPC streaming */
  private sink: LogSink | null = null;

  /**
   * Registers a native logging sink callback.
   *
   * @param sink - Callback delivering log entries to native storage.
   */
  public setSink(sink: LogSink | null): void {
    this.sink = sink;
  }

  /**
   * Records a log entry and dispatches to console and optional sink.
   *
   * @param level - Log severity level.
   * @param module - Module identifier.
   * @param message - Diagnostic message content.
   */
  public log(level: LogLevel, module: string, message: string): void {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      module,
      message,
    };

    this.buffer.push(entry);
    if (this.buffer.length > this.maxBufferSize) {
      this.buffer.shift();
    }

    const formatted = `[${entry.timestamp}] [${level}] [${module}] ${message}`;

    switch (level) {
      case 'ERROR':
        console.error(formatted);
        break;
      case 'WARN':
        console.warn(formatted);
        break;
      default:
        console.log(formatted);
        break;
    }

    // Deliver to registered transport sink if attached
    if (this.sink) {
      try {
        this.sink(level, module, message);
      } catch (err) {
        console.warn('[DiagnosticLogger] Log sink failed:', err);
      }
    }
  }

  /**
   * Logs informational message.
   *
   * @param module - Component name.
   * @param message - Description.
   */
  public info(module: string, message: string): void {
    this.log('INFO', module, message);
  }

  /**
   * Logs warning message.
   *
   * @param module - Component name.
   * @param message - Description.
   */
  public warn(module: string, message: string): void {
    this.log('WARN', module, message);
  }

  /**
   * Logs error message.
   *
   * @param module - Component name.
   * @param message - Description.
   */
  public error(module: string, message: string): void {
    this.log('ERROR', module, message);
  }

  /**
   * Tracks operation latency and warns if duration exceeds threshold.
   *
   * @param module - Component name.
   * @param operation - Operation label.
   * @param startTime - `performance.now()` start mark.
   */
  public perf(module: string, operation: string, startTime: number): void {
    const duration = Math.round(performance.now() - startTime);
    const level: LogLevel = duration > 100 ? 'WARN' : 'INFO';
    this.log(level, module, `PERF: ${operation} completed in ${duration}ms`);
  }

  /**
   * Returns copy of recent memory buffered log entries.
   *
   * @returns Array of recent [`LogEntry`].
   */
  public getRecentLogs(): LogEntry[] {
    return [...this.buffer];
  }
}

/** Global singleton diagnostic logger instance */
export const Logger = new DiagnosticLogger();
