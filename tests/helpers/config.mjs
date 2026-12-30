// Shared test server configuration for all Integration / E2E / Visual scripts.
export function getBaseUrl() {
  if (process.env.BASE_URL) return process.env.BASE_URL.replace(/\/+$/, '');
  if (process.env.LOCAL_HUB) return process.env.LOCAL_HUB.replace(/\/+$/, '');
  const port = process.env.HUB_PORT || '8792';
  return `http://127.0.0.1:${port}`;
}

export async function waitForServer(baseUrl = getBaseUrl(), timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  let lastErr = '';
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${baseUrl}/api/health`);
      if (res.ok) return true;
      lastErr = `HTTP ${res.status}`;
    } catch (e) {
      lastErr = e.message;
    }
    await new Promise(r => setTimeout(r, 250));
  }
  throw new Error(`Test server at ${baseUrl} is not ready after ${timeoutMs}ms (${lastErr})`);
}
