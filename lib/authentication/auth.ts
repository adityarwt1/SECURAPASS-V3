import { TokenInterface } from '@/projectStructureJson/structure'
import jwt from 'jsonwebtoken'
import { cookies } from 'next/headers'


export const createRefreshToken = async (tokenPayload:TokenInterface):Promise<string> =>{
    try {
        if(!tokenPayload) return ""
       const refreshTokenSecret = process.env.REFRESH_TOKEN_SECRET
       if(!refreshTokenSecret) return ""

       const refreshToken = jwt.sign(tokenPayload, refreshTokenSecret,{
        expiresIn:"30d"
       })

       if(!refreshToken) return ""
       else return refreshToken
    } catch (error) {
        console.log((error as Error).message)
        return ""
    }
}

export const saveToCookies = async (token:string,key:"ACCESS_TOKEN"|"REFRESH_TOKEN"):Promise<boolean>=>  {
    try {
        if(!token || !key) return false
       const browserCookies = await cookies() 
        browserCookies.set(key, token,{
            httpOnly:true,
            sameSite:'strict',
            path:"/",
            secure:true
        })
        return true
    } catch (error) {
        console.log((error as Error ).message)
        return false
    }
}

export const createAccessToken =async (tokenPayload:TokenInterface):Promise<string>=>{
    try {
        if(!tokenPayload) return ""
       const refreshTokenSecret = process.env.ACCESS_TOKEN_SECRET
       if(!refreshTokenSecret) return ""

       const refreshToken = jwt.sign(tokenPayload, refreshTokenSecret,{
        expiresIn:"1h"
       })

       if(!refreshToken) return ""
       else return refreshToken
    } catch (error) {
        console.log((error as Error).message)
        return ""
    }
}
