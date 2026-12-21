/** Calls one of the site's own API routes. With a body it sends a POST. */
export async function request<T>(url: string, body?: unknown): Promise<T> {
  const res = await fetch(
    url,
    body ? { method: "POST", body: JSON.stringify(body) } : undefined,
  );
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  return res.json();
}
