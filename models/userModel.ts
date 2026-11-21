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
    passwordData?: typeof PasswordInterfaceMongoose[]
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
    passwordData:[PasswordInterfaceMongoose]
}, { timestamps: true })

const UserModelSchema = mongoose.models.User || mongoose.model<UserModelInterface>("User", UserModel)
export default UserModelSchema