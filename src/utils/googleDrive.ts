import { AppState } from '../types';

const DRIVE_API = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_API = 'https://www.googleapis.com/upload/drive/v3';
const STATE_FILENAME = 'openloop-state.json';

interface DriveFileList {
  files?: { id: string; name: string; modifiedTime?: string }[];
}

async function findStateFileId(accessToken: string): Promise<string | null> {
  const query = encodeURIComponent(`name = '${STATE_FILENAME}' and trashed = false`);
  const res = await fetch(
    `${DRIVE_API}/files?spaces=appDataFolder&q=${query}&fields=files(id,name,modifiedTime)`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (!res.ok) {
    throw new Error(`Google Drive lookup failed (${res.status}).`);
  }
  const data = (await res.json()) as DriveFileList;
  return data.files?.[0]?.id ?? null;
}

export async function loadStateFromDrive(accessToken: string): Promise<AppState | null> {
  const fileId = await findStateFileId(accessToken);
  if (!fileId) return null;

  const res = await fetch(`${DRIVE_API}/files/${fileId}?alt=media`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    throw new Error(`Google Drive read failed (${res.status}).`);
  }

  const parsed = (await res.json()) as Partial<AppState>;
  if (
    parsed.version !== 1 ||
    !Array.isArray(parsed.groceryWindows) ||
    !Array.isArray(parsed.groceryItems) ||
    !Array.isArray(parsed.openLoops)
  ) {
    return null;
  }
  return parsed as AppState;
}

export async function saveStateToDrive(accessToken: string, state: AppState): Promise<void> {
  const existingId = await findStateFileId(accessToken);
  const metadata = existingId
    ? { name: STATE_FILENAME }
    : { name: STATE_FILENAME, parents: ['appDataFolder'] };

  const boundary = 'openloop_boundary_v2';
  const body = [
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    JSON.stringify(metadata),
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    JSON.stringify(state),
    `--${boundary}--`,
  ].join('\r\n');

  const url = existingId
    ? `${DRIVE_UPLOAD_API}/files/${existingId}?uploadType=multipart`
    : `${DRIVE_UPLOAD_API}/files?uploadType=multipart`;

  const res = await fetch(url, {
    method: existingId ? 'PATCH' : 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': `multipart/related; boundary=${boundary}`,
    },
    body,
  });

  if (!res.ok) {
    throw new Error(`Google Drive save failed (${res.status}).`);
  }
}
