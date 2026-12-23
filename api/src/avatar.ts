const AVATAR_HOST = "avatars.githubusercontent.com";
const AVATAR_TYPES = ["image/png", "image/jpeg", "image/gif", "image/webp"];
const MAX_AVATAR_BYTES = 1024 * 1024;
const TIMEOUT_MS = 3000;

/**
 * The avatar as a data URI, or null when it cannot be had quickly: the card
 * then shows initials, because the app waiting for it will not wait long.
 */
export async function loadAvatar(
  avatarUrl: string,
  size = 400,
): Promise<string | null> {
  try {
    const url = new URL(avatarUrl);

    if (url.protocol !== "https:" || url.hostname !== AVATAR_HOST) {
      return null;
    }

    url.searchParams.set("s", String(size));

    const response = await fetch(url.toString(), {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const type = response.headers.get("content-type")?.split(";")[0]?.trim() ?? "";

    if (!response.ok || !AVATAR_TYPES.includes(type)) {
      return null;
    }

    const bytes = new Uint8Array(await response.arrayBuffer());

    return bytes.length <= MAX_AVATAR_BYTES
      ? `data:${type};base64,${toBase64(bytes)}`
      : null;
  } catch {
    return null;
  }
}

function toBase64(bytes: Uint8Array): string {
  let binary = "";

  // In slices: a call takes only so many arguments.
  for (let index = 0; index < bytes.length; index += 8192) {
    binary += String.fromCharCode(...bytes.subarray(index, index + 8192));
  }

  return btoa(binary);
}
