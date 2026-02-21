import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

const findGoogleClientIdFromRootJson = (): string | undefined => {
  try {
    const rootDir = process.cwd();
    const files = fs.readdirSync(rootDir);
    const googleJson = files.find((file) => file.startsWith('client_secret_') && file.endsWith('.json'));
    if (!googleJson) return undefined;

    const fullPath = path.join(rootDir, googleJson);
    const raw = fs.readFileSync(fullPath, 'utf8');
    const parsed = JSON.parse(raw) as { web?: { client_id?: string } };
    const clientId = parsed.web?.client_id?.trim();
    return clientId || undefined;
  } catch {
    return undefined;
  }
};

if (!process.env.VITE_GOOGLE_CLIENT_ID) {
  const detectedClientId = findGoogleClientIdFromRootJson();
  if (detectedClientId) {
    process.env.VITE_GOOGLE_CLIENT_ID = detectedClientId;
  }
}

export default defineConfig({
  plugins: [react()],
  base: '/'
});
