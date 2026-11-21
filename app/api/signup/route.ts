import { API_Respnose } from "@/interfaces/apiResponse";
import { badRequest, conflict, internalServerIssue } from "@/lib/apiResponse";
import { createAccessToken, createRefreshToken, saveToCookies } from "@/lib/authentication/auth";
import { mongodbFieldSelect } from "@/lib/filedSelectorMongodb";
import { mongooseConnect } from "@/lib/mongodb";
import UserModelSchema from "@/models/userModel";
import bcrypt from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest): Promise<NextResponse<API_Respnose>> {
    try {
        await mongooseConnect()
        const { username, password } = await req.json()

        if (!username || !password) return badRequest("Please Provide username and password both!")

        const isExist = await UserModelSchema.findOne({ username }).select(mongodbFieldSelect.signInUserCheck)
        if (isExist) return conflict("User already exist with this username!")

        const hashedPassword = await bcrypt.hash(password, 10)
        const userObject = new UserModelSchema({ username, password: hashedPassword })

        const refreshToken = await createRefreshToken({ username })
        const accessToken = await createAccessToken({ username })
        await saveToCookies(accessToken, "ACCESS_TOKEN")
        await saveToCookies(refreshToken, "REFRESH_TOKEN")
        userObject.refreshToken = refreshToken

        await userObject.save()

        return new NextResponse(null , {status:201})
    } catch (error) {
        console.log((error as Error).message)
        return internalServerIssue()

    }

}