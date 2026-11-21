import { PasswordInterface, Userinterace } from "@/projectStructureJson/structure";
import mongoose, { Schema } from "mongoose";

const PasswordInterfaceMongoose: Schema<PasswordInterface> = new Schema({
    argonPassword: {
        nonce: {
            type: String,
            required: true
        },
        salt: {
            type: String,
            required: true
        },
        ciphertext: {
            type: String,
            required: true
        },
        authTag: {
            type: String,
            required: true
        },

    },
    siteDomain: {
        type: String,
        required: true
    },
    username: {
        type: String,
        required: true
    }
}, { timestamps: true })
export interface UserModelInterface extends Userinterace {
    passwordData?: PasswordInterface[]
    signInAttemptCount?: number
    signInAttemptWindowEndsAt?: Date | null
}

const UserModel: Schema<UserModelInterface> = new Schema({
    username: {
        type: String,
        required: true,
        index:true
    },
    refreshToken: {
        type: String,
        required: true
    },
    password: {
        type: String,
        required: true
    },
    signInAttemptCount: {
        type: Number,
        default: 0,
        min: 0
    },
    signInAttemptWindowEndsAt: {
        type: Date,
        default: null
    },
    passwordData:[PasswordInterfaceMongoose]
}, { timestamps: true })

const UserModelSchema = mongoose.models.User || mongoose.model<UserModelInterface>("User", UserModel)
export default UserModelSchema