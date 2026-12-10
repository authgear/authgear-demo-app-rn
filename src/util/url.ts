// The host of an http(s) URL for display, e.g. "example.com" for
// "https://example.com/". Anything else is returned as given.
export function displayHost(url: string): string {
  const match = /^https?:\/\/([^/?#]+)/i.exec(url.trim());
  return match?.[1] ?? url;
}
