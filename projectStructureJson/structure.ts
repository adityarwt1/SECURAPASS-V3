export interface Userinterace {
    username:string
    password:string
    refreshToken:string
}
export interface ArgonPasswordResponse {
        salt:string,
        nonce:string,
        ciphertext:string
        authTag:string
    }
export interface PasswordInterface {
    siteDomain:string
    argonPassword:ArgonPasswordResponse
    username:string
}

export interface TokenInterface {
    username:string
    exp?:number
}

