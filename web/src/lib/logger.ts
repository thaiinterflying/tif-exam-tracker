type LogValue = string | number | boolean | null | undefined;

export type LogFields = {
  requestId?: string;
  actorId?: string;
  action?: string;
  entityType?: string;
  entityId?: string;
  durationMs?: number;
  errorCode?: string | null;
} & Record<string, LogValue>;

function write(level: "debug" | "info" | "warn" | "error", message: string, fields: LogFields) {
  const line = JSON.stringify({
    level,
    msg: message,
    ...fields,
    timestamp: new Date().toISOString(),
  });

  if (level === "error") {
    console.error(line);
    return;
  }

  if (level === "warn") {
    console.warn(line);
    return;
  }

  console.log(line);
}

export const logger = {
  debug(message: string, fields: LogFields = {}) {
    write("debug", message, fields);
  },
  info(message: string, fields: LogFields = {}) {
    write("info", message, fields);
  },
  warn(message: string, fields: LogFields = {}) {
    write("warn", message, fields);
  },
  error(message: string, fields: LogFields = {}) {
    write("error", message, fields);
  },
};
