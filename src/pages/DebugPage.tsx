import { useMemo } from 'react';
import { TooltipButton } from '../components/TooltipButton';
import { useAppState } from '../state/AppStateContext';
import { downloadTextFile } from '../lib/exporters';

export const DebugPage = () => {
  const { state } = useAppState();
  const logs = useMemo(() => [...state.logs].reverse().slice(0, 200), [state.logs]);
  const text = logs.map((entry) => `${entry.timestamp} [${entry.level}] ${entry.event} ${JSON.stringify(entry.payload || {})}`).join('\n');

  return (
    <section data-testid="debug-page">
      <h1>Debug Logs</h1>
      <div className="action-row">
        <TooltipButton
          onClick={() => navigator.clipboard.writeText(text)}
          data-testid="copy-logs-btn"
          tooltip="Copy the latest logs to clipboard for bug reports or issue discussions."
        >
          Copy logs
        </TooltipButton>
        <TooltipButton
          onClick={() => downloadTextFile(`momentum-os-logs-${new Date().toISOString().slice(0, 10)}.txt`, text)}
          data-testid="download-logs-btn"
          tooltip="Download current logs as a text file to attach in diagnostics or backups."
        >
          Download logs
        </TooltipButton>
      </div>

      <pre className="logs" data-testid="logs-list">{text || 'No logs yet.'}</pre>
    </section>
  );
};
