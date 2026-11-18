import { API_Respnose } from "@/interfaces/apiResponse";
import { badRequest, conflict, internalServerIssue } from "@/lib/apiResponse";
import UserModelSchema from "@/models/userModel";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest): Promise<NextResponse<API_Respnose>> {
  try {
    const {username, password} = await req.json()
    if(!username || !password) return badRequest("Please provide username or password!");
    const isExist = await UserModelSchema.findOne({username}).select("username");
    if(!isExist) return conflict("User Not found!");

    
  } catch (error) {
    return NextResponse.json({
      success: false,
      error: { message: (error as Error).message, statusCode: 500 },
    },{
        status:500
    });
  }
}