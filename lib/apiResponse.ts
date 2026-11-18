import { API_Respnose } from "@/interfaces/apiResponse";
import { NextResponse } from "next/server";

export const internalServerIssue = (message?:string, )=> NextResponse.json<API_Respnose>({
    success:false,
    error:{
        statusCode:500,
        message:message || "Internal server issue!"
    }
},{
    status:500
})

export const badRequest = (message?:string, )=> NextResponse.json<API_Respnose>({
    success:false,
    error:{
        statusCode:400,
        message:message || "Bad Request!"
    }
},{
    status:400
})

export const conflict = (message?:string, )=> NextResponse.json<API_Respnose>({
    success:false,
    error:{
        statusCode:409,
        message:message || "already exist with this information!"
    }
},{
    status:409
})

export const unauthorized = (message?:string, )=> NextResponse.json<API_Respnose>({
    success:false,
    error:{
        statusCode:401,
        message:message || "already exist with this information!"
    }
},{
    status:401
})