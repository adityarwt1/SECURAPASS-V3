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
            secure: process.env.NODE_ENV === "production"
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
        const accessToken = req.cookies.get(CookieNameEnum.AccessToken)?.value
        const refreshToken = req.cookies.get(CookieNameEnum.RefreshToken)?.value
        const accessTokenSecret = process.env.ACCESS_TOKEN_SECRET
        const refreshTokenSecret = process.env.REFRESH_TOKEN_SECRET
        if (!refreshToken || !accessTokenSecret || !refreshTokenSecret) return null

        const getUsername = (token: string, secret: string): string | null => {
            const payload = jwt.verify(token, secret)
            return typeof payload === "object" && typeof payload.username === "string" && payload.username
                ? payload.username
                : null
        }

        let refreshUsername: string | null
        try {
            refreshUsername = getUsername(refreshToken, refreshTokenSecret)
        } catch {
            return null
        }
        if (!refreshUsername) return null

        const userObject = await UserModelSchema.findOne({ username: refreshUsername })
            .select(mongodbFieldSelect.refreshTokenCheckSelectField)
        if (!userObject || refreshToken !== userObject.refreshToken) return null

        if (accessToken && accessTokenSecret) {
            try {
                if (getUsername(accessToken, accessTokenSecret) === refreshUsername) {
                    return refreshUsername
                }
            } catch {
                // An invalid or expired access token can be renewed with the validated refresh token.
            }
        }

        const newAccessToken = await createAccessToken({ username: refreshUsername })
        const newRefreshToken = await createRefreshToken({ username: refreshUsername })
        if (!newAccessToken || !newRefreshToken) return null

        const rotatedUser = await UserModelSchema.findOneAndUpdate(
            { username: refreshUsername, refreshToken },
            { $set: { refreshToken: newRefreshToken } },
            { runValidators: true }
        ).select("_id")
        if (!rotatedUser) return null

        const accessCookieSaved = await saveToCookies(newAccessToken, CookieNameEnum.AccessToken)
        const refreshCookieSaved = await saveToCookies(newRefreshToken, CookieNameEnum.RefreshToken)
        if (!accessCookieSaved || !refreshCookieSaved) return null

        return refreshUsername
    } catch (error) {
        console.log((error as Error).message)
        return null
    }
}