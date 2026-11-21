import { badRequest, internalServerIssue, unauthorized } from "@/lib/apiResponse";
import { verifyToken } from "@/lib/authentication/auth";
import { encryptPasswordv1 } from "@/lib/passwordEncryption";
import UserModelSchema from "@/models/userModel";
import { PasswordInterface } from "@/projectStructureJson/structure";
import { NextRequest, NextResponse } from "next/server";
import { API_Respnose } from "@/interfaces/apiResponse";

export async function POST(req: NextRequest): Promise<NextResponse<API_Respnose>> {
    try {
        const authenticatedUsername = await verifyToken(req)
        if (!authenticatedUsername) return unauthorized()

        const { siteDomain, password, username } = await req.json()
        if (
            typeof siteDomain !== "string" ||
            !siteDomain ||
            typeof username !== "string" ||
            !username ||
            typeof password !== "string" ||
            !password
        ) {
            return badRequest("Please provide siteDomain, username, and password.")
        }

        const encryptedPassword = await encryptPasswordv1(password)
        if (typeof encryptedPassword === "string") {
            return internalServerIssue("Failed to encrypt password")
        }

        const passwordData: PasswordInterface = {
            argonPassword: encryptedPassword,
            siteDomain,
            username
        }

        const updatedUser = await UserModelSchema.findOneAndUpdate(
            { username: authenticatedUsername },
            { $push: { passwordData } },
            { runValidators: true }
        ).select("_id")

        if (!updatedUser) return unauthorized()

        return new NextResponse(null, {status:201})
    } catch (error) {
        console.log((error as Error).message)
        return internalServerIssue()
    }
}