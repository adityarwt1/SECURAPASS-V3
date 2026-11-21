import { API_Respnose } from "@/interfaces/apiResponse";
import bcryptjs from 'bcryptjs'
import { badRequest, conflict, internalServerIssue } from "@/lib/apiResponse";
import UserModelSchema from "@/models/userModel";
import { NextRequest, NextResponse } from "next/server";
import { createAccessToken, createRefreshToken, saveToCookies } from "@/lib/authentication/auth";
import { mongooseConnect } from "@/lib/mongodb";
import { mongodbFieldSelect } from "@/lib/filedSelectorMongodb";

export async function POST(req: NextRequest): Promise<NextResponse<API_Respnose>> {
   try {
      await mongooseConnect()
      const { username, password } = await req.json()
      if (!username || !password) return badRequest("Please provide username or password!");
      const userObject = await UserModelSchema.findOne({ username }).select(mongodbFieldSelect.signInUserModelFetch);
      if (!userObject) return conflict("User Not found!");

      const isCorrectPassword = await bcryptjs.compare(password, userObject.password)
      if (!isCorrectPassword) return badRequest("Wrong Password!")

      const refreshToken = await createRefreshToken({ username })
      const accessToken = await createAccessToken({ username })

      if (!refreshToken || !accessToken) return internalServerIssue()

      await saveToCookies(refreshToken, "REFRESH_TOKEN")
      await saveToCookies(accessToken, "ACCESS_TOKEN")

      return new NextResponse(null, {status:200})
   } catch (error) {
      return internalServerIssue((error as Error).message || "Internal server issue!")
   }
}