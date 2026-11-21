import { API_Respnose } from "@/interfaces/apiResponse";
import { badRequest, internalServerIssue, unauthorized } from "@/lib/apiResponse";
import { verifyToken } from "@/lib/authentication/auth";
import { decryptPassword, encryptPasswordv1 } from "@/lib/passwordEncryption";
import UserModelSchema from "@/models/userModel";
import { PasswordInterface } from "@/projectStructureJson/structure";
import { NextRequest, NextResponse } from "next/server";
import { Types } from "mongoose";

const MAX_PAGE_SIZE = 20;
const DEFAULT_PAGE_SIZE = 10;

interface PasswordPageResult {
    total: number;
    passwordData: Array<PasswordInterface & { _id: Types.ObjectId }>;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === "object" && value !== null && !Array.isArray(value);

const parsePositiveInteger = (value: string | null, fallback: number): number | null => {
    if (value === null) return fallback;
    if (!/^[1-9]\d*$/.test(value)) return null;

    const parsed = Number(value);
    return Number.isSafeInteger(parsed) ? parsed : null;
};

const passwordNotFound = (): NextResponse<API_Respnose> =>
    NextResponse.json<API_Respnose>(
        { success: false, error: { statusCode: 404, message: "Password entry not found." } },
        { status: 404 }
    );

export async function POST(req: NextRequest): Promise<NextResponse> {
    try {
        const authenticatedUsername = await verifyToken(req);
        if (!authenticatedUsername) return unauthorized();

        const body: unknown = await req.json();
        if (!isRecord(body)) return badRequest("Please provide siteDomain, username, and password.");

        const { siteDomain, password, username } = body;
        if (
            typeof siteDomain !== "string" ||
            !siteDomain ||
            typeof username !== "string" ||
            !username ||
            typeof password !== "string" ||
            !password
        ) {
            return badRequest("Please provide siteDomain, username, and password.");
        }

        const encryptedPassword = await encryptPasswordv1(password);
        if (typeof encryptedPassword === "string") {
            return internalServerIssue("Failed to encrypt password");
        }

        const passwordData: PasswordInterface = {
            argonPassword: encryptedPassword,
            siteDomain,
            username
        };

        const updatedUser = await UserModelSchema.findOneAndUpdate(
            { username: authenticatedUsername },
            { $push: { passwordData } },
            { runValidators: true }
        ).select("_id");

        if (!updatedUser) return unauthorized();

        return new NextResponse(null, { status: 201 });
    } catch (error) {
        console.log((error as Error).message);
        return internalServerIssue();
    }
}

export async function GET(req: NextRequest): Promise<NextResponse> {
    try {
        const authenticatedUsername = await verifyToken(req);
        if (!authenticatedUsername) return unauthorized();

        const searchParams = new URL(req.url).searchParams;
        const page = parsePositiveInteger(searchParams.get("page"), 1);
        const requestedLimit = parsePositiveInteger(searchParams.get("limit"), DEFAULT_PAGE_SIZE);
        const search = searchParams.get("search")?.trim() ?? "";

        if (page === null || requestedLimit === null) {
            return badRequest("page and limit must be positive integers.");
        }
        if (search.length > 100) return badRequest("search must be 100 characters or fewer.");

        const limit = Math.min(requestedLimit, MAX_PAGE_SIZE);
        const skip = (page - 1) * limit;
        if (!Number.isSafeInteger(skip)) return badRequest("page is too large.");

        const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const matchingPasswords = {
            $filter: {
                input: { $ifNull: ["$passwordData", []] },
                as: "entry",
                cond: search
                    ? {
                        $or: [
                            {
                                $regexMatch: {
                                    input: { $ifNull: ["$$entry.siteDomain", ""] },
                                    regex: escapedSearch,
                                    options: "i"
                                }
                            },
                            {
                                $regexMatch: {
                                    input: { $ifNull: ["$$entry.username", ""] },
                                    regex: escapedSearch,
                                    options: "i"
                                }
                            }
                        ]
                    }
                    : true
            }
        };

        const [result] = await UserModelSchema.aggregate<PasswordPageResult>([
            { $match: { username: authenticatedUsername } },
            {
                $project: {
                    _id: 0,
                    total: { $size: matchingPasswords },
                    passwordData: { $slice: [matchingPasswords, skip, limit] }
                }
            }
        ]);
        if (!result) return unauthorized();

        const masterPassword = process.env.ARGON_MASTER_PASSWORD;
        if (!masterPassword) return internalServerIssue();

        const passwords = await Promise.all(
            result.passwordData.map(async (entry) => ({
                id: String(entry._id),
                siteDomain: entry.siteDomain,
                username: entry.username,
                password: await decryptPassword(entry.argonPassword, masterPassword)
            }))
        );
        const totalPages = Math.ceil(result.total / limit);

        return NextResponse.json<API_Respnose>(
            {
                success: true,
                data: {
                    passwords,
                    pagination: {
                        page,
                        limit,
                        total: result.total,
                        totalPages,
                        hasNextPage: page < totalPages,
                        hasPreviousPage: page > 1
                    },
                    search
                }
            },
            { headers: { "Cache-Control": "no-store" } }
        );
    } catch (error) {
        console.log((error as Error).message);
        return internalServerIssue();
    }
}

export async function PATCH(req: NextRequest): Promise<NextResponse> {
    try {
        const authenticatedUsername = await verifyToken(req);
        if (!authenticatedUsername) return unauthorized();

        const body: unknown = await req.json();
        if (!isRecord(body) || typeof body.id !== "string" || !/^[\da-f]{24}$/i.test(body.id)) {
            return badRequest("A valid password entry id is required.");
        }

        const updates: Record<string, unknown> = {};
        for (const field of ["siteDomain", "username"] as const) {
            if (field in body) {
                if (typeof body[field] !== "string" || !body[field]) {
                    return badRequest(`${field} must be a non-empty string.`);
                }
                updates[`passwordData.$.${field}`] = body[field];
            }
        }

        if ("password" in body) {
            if (typeof body.password !== "string" || !body.password) {
                return badRequest("password must be a non-empty string.");
            }

            const encryptedPassword = await encryptPasswordv1(body.password);
            if (typeof encryptedPassword === "string") {
                return internalServerIssue("Failed to encrypt password");
            }
            updates["passwordData.$.argonPassword"] = encryptedPassword;
        }

        if (Object.keys(updates).length === 0) {
            return badRequest("Provide at least one field to update.");
        }

        const updatedUser = await UserModelSchema.findOneAndUpdate(
            { username: authenticatedUsername, "passwordData._id": body.id },
            { $set: updates },
            { runValidators: true }
        ).select("_id");
        if (!updatedUser) return passwordNotFound();

        return NextResponse.json<API_Respnose>({ success: true });
    } catch (error) {
        console.log((error as Error).message);
        return internalServerIssue();
    }
}

export async function DELETE(req: NextRequest): Promise<NextResponse> {
    try {
        const authenticatedUsername = await verifyToken(req);
        if (!authenticatedUsername) return unauthorized();

        const id = new URL(req.url).searchParams.get("id");
        if (!id || !/^[\da-f]{24}$/i.test(id)) {
            return badRequest("A valid password entry id is required.");
        }

        const updatedUser = await UserModelSchema.findOneAndUpdate(
            { username: authenticatedUsername, "passwordData._id": id },
            { $pull: { passwordData: { _id: id } } },
            { runValidators: true }
        ).select("_id");
        if (!updatedUser) return passwordNotFound();

        return new NextResponse(null, { status: 204 });
    } catch (error) {
        console.log((error as Error).message);
        return internalServerIssue();
    }
}
