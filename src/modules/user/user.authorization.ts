import { RoleEnum } from "../../database/model/User.model";


export const endPoint ={
  profile:[RoleEnum.user, RoleEnum.admin],
  hardDelete:[RoleEnum.admin]
}