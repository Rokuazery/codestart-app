export type ExecutionStatus = {
  id: number;
  description: string;
};

export type ExecutionResult = {
  status: ExecutionStatus;
  stdout: string | null;
  stderr: string | null;
  compileOutput: string | null;
  message: string | null;
  time: string | null;
  memory: number | null;
};
