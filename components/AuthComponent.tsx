"use client"
import Link from "next/link";
import { useRouter, useSearchParams } from 'next/navigation'
import React, { ChangeEvent, useState } from "react";

interface FormData {
    username: string
    password: string
}
const AuthComponent = () => {

    const [error, setError] = useState<string>("")
    const router = useRouter()
    const [formData, setFormData] = useState<FormData>({
        password: "",
        username: ""
    })
    const searchParams = useSearchParams()
    const mode = searchParams.get("m") === "signup" ? "Signup" : "Signin"

    const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target

        setFormData((prev) => ({
            ...prev,
            [name]: value
        }))
    }

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        setError("")
        if (!formData.username || !formData.password) {
            setError("Enter password and username!")
            return
        }
        if (mode == "Signin") {
            const response = await fetch("/api/signin", {
                method: "POST",
                headers: {
                    'Content-Type': "application/json"
                },
                body: JSON.stringify(formData)
            })
            if (response.ok) return router.refresh()
            const { error } = await response.json()
            return setError(error.message)
        } else {
            const response = await fetch("/api/signup", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(formData)
            })
            if (response.ok) return router.refresh()
            const { error } = await response.json()
            setError(error.message)
        }
    }
    return (
        <div className="w-full h-screen bg-white text-zinc-950 flex justify-center items-center">
            <form onSubmit={handleSubmit} className="w-96 border-2 border-zinc-950/15  h-fit shadow-md px-4 py-2 flex flex-col items-center justify-center gap-2">
                {/* <span className="font-bold ">LOGIN</span> */}
                <label htmlFor="username" className="w-full ">Username</label>
                <input type="text" name="username" className="border w-full px-1 outline-0 border-zinc-950/15" onChange={handleInputChange} />
                <label htmlFor="password" className="w-full ">Password</label>
                <input type="password" name="password" className="border w-full px-1 outline-0 border-zinc-950/15" onChange={handleInputChange} />
                <button type="submit" className="bg-zinc-950 text-white w-full border shadow-md border-zinc-950/15 ">{mode}</button>
                <span className="text-[10px] text-gray-400 w-full">
                    <Link href={mode !== "Signin" ? "/":"?m=signup"}>{mode !== "Signup" ? "Don't have account":"Already have account!"} <span className="underline">{mode !== "Signup" ?"Signup":"Signin"}</span></Link>
                </span>
                {error && <span className="w-full border border-red-500 bg-red-400 px-2 text-white text-shadow">{error}</span>}
            </form>
        </div>)

}



export default AuthComponent