export function invitePath(slug: string): string {
  return `/invite/${slug}`;
}

/**
 * The GitHub username in what someone typed or pasted: "ada", "@ada" or
 * "https://github.com/ada". Null when there is none.
 */
export function readGitHubUsername(text: string): string | null {
  const name = text
    .trim()
    .replace(/^(https?:\/\/)?(www\.)?github\.com\//i, "")
    .replace(/^@/, "")
    .replace(/[/?#].*$/, "");

  return /^[a-z\d](?:[a-z\d-]{0,38})$/i.test(name) ? name : null;
}

export type InviteErrorKey =
  | "invite.error.signedOut"
  | "invite.error.rateLimited"
  | "invite.error.notFound"
  | "invite.error.self"
  | "invite.error.username"
  | "invite.error.full"
  | "invite.error.blocked"
  | "invite.error.generic";

const BY_CODE: Record<string, InviteErrorKey> = {
  rate_limited: "invite.error.rateLimited",
  account_not_found: "invite.error.notFound",
  self: "invite.error.self",
  invalid_username: "invite.error.username",
  invites_full: "invite.error.full",
  blocked: "invite.error.blocked",
};

/** Which message explains an invite that failed. */
export function inviteErrorKey(cause: unknown): InviteErrorKey {
  const { status, code } = (
    typeof cause === "object" && cause !== null ? cause : {}
  ) as { status?: unknown; code?: unknown };

  if (status === 401) {
    return "invite.error.signedOut";
  }

  return (typeof code === "string" && BY_CODE[code]) || "invite.error.generic";
}
