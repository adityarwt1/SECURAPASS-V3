"use server"
import React, { Suspense } from "react"
import AuthComponent from "@/components/AuthComponent"
import { CookieNameEnum } from "@/types/cookiesSelect"
import { cookies } from "next/headers"
import jwt from 'jsonwebtoken'
import PasswordVaultPage from "@/components/PasswordVaulPage"

const HomePage = async () => {
  try {

    const cookieStore = await cookies()
    const refreshToken = cookieStore.get(CookieNameEnum.RefreshToken)?.value
    if (!refreshToken) return <AuthComponent />
    const autheticated = jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET as string)
    if (!autheticated) return <AuthComponent />
    else return <PasswordVaultPage />
  } catch (error) {
    console.log(error)
    return <AuthComponent />
  }
}


const HomePageWrapper = async () => {
  return (
    <Suspense fallback={<LoadingSreeen />}>
      <HomePage />
    </Suspense>
  )
}

const LoadingSreeen = () => {
  return (
    <div className="w-full h-screen flex justify-centre items-centre"><span className="animate-bounce">Loading....</span></div>
  )
}

export default HomePageWrapper