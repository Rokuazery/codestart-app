export function SampleCase({ input, output }: { input: string; output: string }) {
  return (
    <div className="mt-3 overflow-hidden rounded-box border border-base-300 bg-base-100">
      <div className="border-b border-base-300">
        <h2 className="bg-base-200 px-3 py-1.5 text-sm font-semibold">Input</h2>
        <pre className="overflow-x-auto whitespace-pre p-3 font-mono text-sm">{input}</pre>
      </div>
      <div>
        <h2 className="bg-base-200 px-3 py-1.5 text-sm font-semibold">Output</h2>
        <pre className="overflow-x-auto whitespace-pre p-3 font-mono text-sm">{output}</pre>
      </div>
    </div>
  );
}
