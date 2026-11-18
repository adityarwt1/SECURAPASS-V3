export interface API_Respnose {
    success:boolean,
    data?:unknown
    error?:{
        message?:string,
        statusCode:number
    }
    message?:string
}
