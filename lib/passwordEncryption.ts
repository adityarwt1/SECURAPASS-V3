
import crypto from "node:crypto";
import argon2 from "argon2";
import { ArgonPasswordResponse } from "@/projectStructureJson/structure";

export interface EncryptedPassword {
    salt: string;
    nonce: string;
    ciphertext: string;
    authTag: string;
}

// Generate encryption key from master password
async function deriveKey(masterPassword: string, salt: Buffer): Promise<Buffer> {
    return argon2.hash(masterPassword, {
        type: argon2.argon2id,
        memoryCost: 65536,
        timeCost: 3,
        parallelism: 1,
        hashLength: 32,
        salt,
        raw: true
    });
}

// ENCRYPT FUNCTION
async function encryptPassword(
    password: string,
    masterPassword: string
): Promise<EncryptedPassword> {
    const salt = crypto.randomBytes(16);
    const key = await deriveKey(masterPassword, salt);
    const nonce = crypto.randomBytes(12);

    const cipher = crypto.createCipheriv(
        "aes-256-gcm",
        key,
        nonce
    );

    const encrypted = Buffer.concat([
        cipher.update(password, "utf8"),
        cipher.final()
    ]);

    const authTag = cipher.getAuthTag();

    key.fill(0);

    return {
        salt: salt.toString("base64"),
        nonce: nonce.toString("base64"),
        ciphertext: encrypted.toString("base64"),
        authTag: authTag.toString("base64")
    };
}

// DECRYPT FUNCTION
export async function decryptPassword(
    data: EncryptedPassword,
    masterPassword: string
): Promise<string> {
    const salt = Buffer.from(data.salt, "base64");
    const nonce = Buffer.from(data.nonce, "base64");
    const ciphertext = Buffer.from(data.ciphertext, "base64");
    const authTag = Buffer.from(data.authTag, "base64");

    const key = await deriveKey(masterPassword, salt);

    try {
        const decipher = crypto.createDecipheriv(
            "aes-256-gcm",
            key,
            nonce
        );

        decipher.setAuthTag(authTag);

        const decrypted = Buffer.concat([
            decipher.update(ciphertext),
            decipher.final()
        ]);

        return decrypted.toString("utf8");

    } finally {
        key.fill(0);
    }
}


export const encryptPasswordv1 = async (password:string) : Promise<ArgonPasswordResponse | string >=>{
    try {
        const encryptedPassword = await encryptPassword(password, process.env.ARGON_MASTER_PASSWORD as string)
        return encryptedPassword
    } catch (error) {
        console.log((error as Error).message)
        return ""
    }
}

export const decryptPasswordV2 = async (password:EncryptedPassword):Promise<string>=>{
    try {
        const decryptedPassword = await decryptPassword(password, process.env.ARGON_MASTER_PASSWORD as string)
        return decryptedPassword
    } catch (error) {
        console.log((error as Error).message)
        return ""
    }
}