export class ApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

type ApiOptions = Omit<RequestInit, "body"> & {
  body?: unknown
}

export async function apiClient<T>(url: string, options: ApiOptions = {}): Promise<T> {
  const headers = new Headers(options.headers)

  let body: BodyInit | undefined
  if (options.body instanceof FormData) {
    body = options.body
  } else if (options.body !== undefined) {
    headers.set("Content-Type", "application/json")
    body = JSON.stringify(options.body)
  }

  const response = await fetch(url, {
    ...options,
    body,
    headers,
    credentials: "include",
  })

  if (!response.ok) {
    let message = "请求失败"
    try {
      const payload = await response.json()
      message = payload.error || payload.message || message
    } catch {
      // Keep the generic message when the server does not return JSON.
    }
    throw new ApiError(message, response.status)
  }

  if (response.status === 204) {
    return undefined as T
  }

  return response.json() as Promise<T>
}
