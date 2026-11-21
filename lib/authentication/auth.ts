import { TokenInterface } from '@/projectStructureJson/structure'
import { CookieName, CookieNameEnum } from '@/types/cookiesSelect'
import jwt from 'jsonwebtoken'
import { cookies } from 'next/headers'
import { NextRequest } from 'next/server'
import { mongooseConnect } from '../mongodb'
import UserModelSchema from '@/models/userModel'
import { mongodbFieldSelect } from '../filedSelectorMongodb'


export const createRefreshToken = async (tokenPayload: TokenInterface): Promise<string> => {
    try {
        if (!tokenPayload) return ""
        const refreshTokenSecret = process.env.REFRESH_TOKEN_SECRET
        if (!refreshTokenSecret) return ""

        const refreshToken = jwt.sign(tokenPayload, refreshTokenSecret, {
            expiresIn: "30d"
        })

        if (!refreshToken) return ""
        else return refreshToken
    } catch (error) {
        console.log((error as Error).message)
        return ""
    }
}

export const saveToCookies = async (token: string, key: CookieName): Promise<boolean> => {
    try {
        if (!token || !key) return false
        const browserCookies = await cookies()
        browserCookies.set(key, token, {
            httpOnly: true,
            sameSite: 'strict',
            path: "/",
            secure: true
        })
        return true
    } catch (error) {
        console.log((error as Error).message)
        return false
    }
}

export const createAccessToken = async (tokenPayload: TokenInterface): Promise<string> => {
    try {
        if (!tokenPayload) return ""
        const refreshTokenSecret = process.env.ACCESS_TOKEN_SECRET
        if (!refreshTokenSecret) return ""

        const refreshToken = jwt.sign(tokenPayload, refreshTokenSecret, {
            expiresIn: "1h"
        })

        if (!refreshToken) return ""
        else return refreshToken
    } catch (error) {
        console.log((error as Error).message)
        return ""
    }
}


export const verifyToken = async (req: NextRequest): Promise<string | null> => {
    try {
        const isConnected = await mongooseConnect()
        if (!isConnected) return null
        const token = req.cookies.get(CookieNameEnum.AccessToken)?.value
        if (!token) return null
        let userVerifiedJson: { username: string };
        try {
            userVerifiedJson = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET as string) as { username: string }
            const currentRefreshToken =  req.cookies.get(CookieNameEnum.RefreshToken)?.value
            if(!currentRefreshToken) return null
            const userObject = await UserModelSchema.findOne({username:userVerifiedJson.username}).select(mongodbFieldSelect.refreshTokenCheckSelectField)
            if (!userObject || currentRefreshToken !== userObject.refreshToken) return null

            return userVerifiedJson.username
        } catch (error) {
            console.log((error as Error).message)
            return null
        }
    } catch (error) {
        console.log((error as Error).message)
        return null
    }
}