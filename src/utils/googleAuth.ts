/**
 * Minimal client-side Google Identity Services (OAuth 2.0) wrapper.
 * Requests only hidden Drive appDataFolder and Calendar event scopes (no backend server).
 */

const GOOGLE_SCOPES = [
  'openid',
  'profile',
  'email',
  'https://www.googleapis.com/auth/drive.appdata',
  'https://www.googleapis.com/auth/calendar',
].join(' ');

export interface GoogleUserProfile {
  name: string;
  email: string;
  picture?: string;
}

interface TokenResponse {
  access_token?: string;
  error?: string;
  error_description?: string;
  expires_in?: number;
}

interface TokenClient {
  requestAccessToken: (options?: { prompt?: string }) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (response: TokenResponse) => void;
          }) => TokenClient;
          revoke: (token: string, done?: () => void) => void;
        };
      };
    };
  }
}

export function getGoogleClientId(): string {
  return (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim() ?? '';
}

export function isGoogleConfigured(): boolean {
  return getGoogleClientId().length > 0;
}

export function requestGoogleAccessToken(prompt: 'consent' | '' = ''): Promise<string> {
  return new Promise((resolve, reject) => {
    const clientId = getGoogleClientId();
    if (!clientId) {
      reject(
        new Error('Set VITE_GOOGLE_CLIENT_ID in .env to enable Google Calendar & Drive sync.')
      );
      return;
    }

    const oauth2 = window.google?.accounts?.oauth2;
    if (!oauth2) {
      reject(new Error('Google sign-in script is still loading or blocked offline.'));
      return;
    }

    const client = oauth2.initTokenClient({
      client_id: clientId,
      scope: GOOGLE_SCOPES,
      callback: (response) => {
        if (response.error || !response.access_token) {
          reject(new Error(response.error_description || response.error || 'Google sign-in cancelled.'));
          return;
        }
        resolve(response.access_token);
      },
    });

    client.requestAccessToken({ prompt });
  });
}

export function revokeGoogleToken(accessToken: string): Promise<void> {
  return new Promise((resolve) => {
    const oauth2 = window.google?.accounts?.oauth2;
    if (!oauth2 || !accessToken) {
      resolve();
      return;
    }
    oauth2.revoke(accessToken, () => resolve());
  });
}

export async function fetchGoogleUserProfile(
  accessToken: string
): Promise<GoogleUserProfile | null> {
  try {
    const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as Partial<GoogleUserProfile>;
    if (!data.email && !data.name) return null;
    return {
      name: data.name || data.email || 'Google user',
      email: data.email || '',
      picture: data.picture,
    };
  } catch {
    return null;
  }
}
