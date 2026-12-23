/** Opens GitHub with the name of the repository already filled in. */
export const NEW_README_REPO_URL =
  "https://github.com/new?name=.gitkut&visibility=public";

/** The repository whose README shows on someone's page. */
export function readmeRepoUrl(username: string): string {
  return `https://github.com/${encodeURIComponent(username)}/.gitkut`;
}
