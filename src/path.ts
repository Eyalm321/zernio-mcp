// Builds an API path from a template, percent-encoding every interpolated value so an id
// holding "/", "?" or "#" stays one path segment. "", "." and ".." are refused: encodeURIComponent
// leaves dots as they are and URL parsing collapses dot segments (even as %2e), which would move
// the call, with its API key, to another path.
export function apiPath(strings: TemplateStringsArray, ...values: unknown[]): string {
  let out = strings[0];
  values.forEach((value, i) => {
    const s = String(value);
    if (s === "" || s === "." || s === "..") {
      throw new Error(`Invalid id in request path: ${JSON.stringify(s)}`);
    }
    out += encodeURIComponent(s) + strings[i + 1];
  });
  return out;
}
