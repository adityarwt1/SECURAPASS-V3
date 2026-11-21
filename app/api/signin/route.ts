import { API_Respnose } from "@/interfaces/apiResponse";
import bcryptjs from 'bcryptjs'
import { badRequest, conflict, internalServerIssue } from "@/lib/apiResponse";
import UserModelSchema from "@/models/userModel";
import { NextRequest, NextResponse } from "next/server";
import { createAccessToken, createRefreshToken, saveToCookies } from "@/lib/authentication/auth";
import { mongooseConnect } from "@/lib/mongodb";

const SIGN_IN_ATTEMPT_LIMIT = 5;
const SIGN_IN_WINDOW_MS = 15 * 60 * 1000;

export async function POST(req: NextRequest): Promise<NextResponse<API_Respnose>> {
   try {
      if (!await mongooseConnect()) return internalServerIssue()

      const body: unknown = await req.json()
      if (typeof body !== "object" || body === null || Array.isArray(body)) {
         return badRequest("Please provide username and password.");
      }
      const { username, password } = body as Record<string, unknown>
      if (typeof username !== "string" || !username || typeof password !== "string" || !password) {
         return badRequest("Please provide username and password.");
      }

      const now = new Date()
      const windowEndsAt = new Date(now.getTime() + SIGN_IN_WINDOW_MS)
      const windowExpired = {
         $lte: [
            { $ifNull: ["$signInAttemptWindowEndsAt", new Date(0)] },
            now
         ]
      }
      const userObject = await UserModelSchema.findOneAndUpdate(
         { username },
         [
            {
               $set: {
                  signInAttemptCount: {
                     $cond: [
                        windowExpired,
                        1,
                        { $add: [{ $ifNull: ["$signInAttemptCount", 0] }, 1] }
                     ]
                  },
                  signInAttemptWindowEndsAt: {
                     $cond: [windowExpired, windowEndsAt, "$signInAttemptWindowEndsAt"]
                  }
               }
            }
         ],
         { new: true, updatePipeline: true }
      ).select("password signInAttemptCount signInAttemptWindowEndsAt")

      if (!userObject) return conflict("User Not found!");

      if ((userObject.signInAttemptCount ?? 0) > SIGN_IN_ATTEMPT_LIMIT) {
         const retryAfterSeconds = Math.max(
            1,
            Math.ceil(((userObject.signInAttemptWindowEndsAt?.getTime() ?? now.getTime()) - now.getTime()) / 1000)
         )
         return NextResponse.json<API_Respnose>(
            {
               success: false,
               error: { statusCode: 429, message: "Too many sign-in attempts. Try again later." }
            },
            { status: 429, headers: { "Retry-After": String(retryAfterSeconds) } }
         )
      }

      const isCorrectPassword = await bcryptjs.compare(password, userObject.password)
      if (!isCorrectPassword) return badRequest("Wrong Password!")

      const refreshToken = await createRefreshToken({ username })
      const accessToken = await createAccessToken({ username })

      if (!refreshToken || !accessToken) return internalServerIssue()

      const updatedUser = await UserModelSchema.findOneAndUpdate(
         { username },
         {
            $set: {
               refreshToken,
               signInAttemptCount: 0,
               signInAttemptWindowEndsAt: null
            }
         },
         { runValidators: true }
      ).select("_id")
      if (!updatedUser) return internalServerIssue()

      const refreshCookieSaved = await saveToCookies(refreshToken, "REFRESH_TOKEN")
      const accessCookieSaved = await saveToCookies(accessToken, "ACCESS_TOKEN")
      if (!refreshCookieSaved || !accessCookieSaved) return internalServerIssue()

      return new NextResponse(null, {status:200})
   } catch (error) {
      return internalServerIssue((error as Error).message || "Internal server issue!")
   }
}