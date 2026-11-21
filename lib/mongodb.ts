import mongoose from "mongoose"

export const mongooseConnect  = async ()=>{
    try {
        const isConnectedAlready = mongoose.connection.readyState === 1
        if(isConnectedAlready) return true
        const mongoDbUri = process.env.MONGODB_URI
        if(!mongoDbUri) return false
        const connection =await mongoose.connect(mongoDbUri, {
            dbName:"SECURAPASSV3"
        })
        if(!connection) return false
        else return true
    } catch (error) {
        console.log("Connection in mongo db connection ", (error as Error).message)
        return false
    }
}