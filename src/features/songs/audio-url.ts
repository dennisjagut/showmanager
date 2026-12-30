// The browser loads the audio directly from the API, which checks the login cookie
export function audioUrl(revisionId: number): string {
  return `/api/v1/songs/revisions/${revisionId}/audio`;
}

export function downloadUrl(revisionId: number): string {
  return `${audioUrl(revisionId)}?download=true`;
}
