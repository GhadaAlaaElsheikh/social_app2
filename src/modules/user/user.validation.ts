import {z} from 'zod'
import { logoutEnum } from '../../utils/security/token.security'
import { Types } from 'mongoose'

export const logout={
  body:z.strictObject({
    flag:z.enum(logoutEnum).default(logoutEnum.only)
  })
}

export const freezeAccount={
  params:z.object({
    userId:z.string().optional()
  }).refine(data =>{
    return data?.userId ? Types.ObjectId.isValid(data.userId): true
  },
  {
    error:"invalid object is format", path:["userId"]
  }
)
}
export const hardDelete={
  params:z.strictObject({
    userId:z.string()
  }).refine(data =>{
    return data.userId ? Types.ObjectId.isValid(data.userId): true
  },
  {
    error:"invalid object is format", path:["userId"]
  }
)
}