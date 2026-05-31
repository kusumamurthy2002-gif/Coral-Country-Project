/**
 * Coral MCP client — communicates with coral mcp-stdio via JSON-RPC 2.0.
 * Spawns the coral process, performs the initialize handshake, then
 * sends a tools/call for the sql tool and returns the result rows.
 */

import { spawn } from 'child_process';

/**
 * Run a SQL query through Coral MCP and return rows as an array of objects.
 * @param {string} sql
 * @returns {Promise<Array<Object>>}
 */
export async function runCoralQuery(sql) {
  return new Promise((resolve, reject) => {
    const coral = spawn('coral', ['mcp-stdio'], {
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    let buffer = '';
    let initialized = false;
    let reqId = 1;

    const send = (method, params) => {
      const msg = JSON.stringify({ jsonrpc: '2.0', id: reqId++, method, params });
      coral.stdin.write(msg + '\n');
    };

    coral.stdout.on('data', (chunk) => {
      buffer += chunk.toString();
      const lines = buffer.split('\n');
      buffer = lines.pop();

      for (const line of lines) {
        if (!line.trim()) continue;
        let msg;
        try { msg = JSON.parse(line); } catch { continue; }

        // Initialization handshake complete — now send the SQL query
        if (!initialized && msg.result && msg.result.capabilities !== undefined) {
          initialized = true;
          coral.stdin.write(
            JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n'
          );
          send('tools/call', { name: 'sql', arguments: { query: sql } });
          continue;
        }

        // Tool call response
        if (msg.result && msg.result.content) {
          let rows = [];
          for (const item of msg.result.content) {
            if (item.type === 'text') {
              try {
                const parsed = JSON.parse(item.text);
                rows = Array.isArray(parsed) ? parsed : (parsed.rows ?? []);
              } catch { /* plain text, ignore */ }
            }
          }
          coral.stdin.end();
          resolve(rows);
          return;
        }

        if (msg.error) {
          coral.stdin.end();
          reject(new Error(`Coral error: ${msg.error.message}`));
          return;
        }
      }
    });

    coral.stderr.on('data', (data) => {
      const t = data.toString();
      if (t.toLowerCase().includes('fatal') || t.toLowerCase().includes('panic')) {
        reject(new Error(`Coral fatal: ${t}`));
      }
    });

    coral.on('error', (err) => {
      if (err.code === 'ENOENT') {
        reject(new Error(
          'coral not found. Install: brew install withcoral/tap/coral\n' +
          'Docs: https://withcoral.com/docs'
        ));
      } else {
        reject(err);
      }
    });

    coral.on('close', (code) => {
      if (code !== 0 && code !== null) {
        reject(new Error(`Coral exited with code ${code}`));
      }
    });

    // Start MCP handshake
    send('initialize', {
      protocolVersion: '2024-11-05',
      capabilities: {},
      clientInfo: { name: 'countries-explorer', version: '1.0.0' },
    });

    setTimeout(() => { coral.kill(); reject(new Error('Coral timed out')); }, 30_000);
  });
}

/**
 * Quick connectivity check.
 * @returns {Promise<boolean>}
 */
export async function checkCoralConnection() {
  try {
    await runCoralQuery('SELECT 1 AS ok');
    return true;
  } catch {
    return false;
  }
}
