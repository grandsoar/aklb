import { NextRequest } from "next/server"

import { jsonError, requireUser } from "@/lib/auth"
import { graphPayload } from "@/lib/mock-data"

export async function GET(request: NextRequest) {
  try {
    await requireUser()
    const kbId = request.nextUrl.searchParams.get("kbId") || undefined
    return Response.json(graphPayload(kbId))
  } catch (error) {
    return jsonError(error)
  }
}
