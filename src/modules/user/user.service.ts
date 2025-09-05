import { Request, Response } from "express"
import { ILogoutDTto } from "./user.dto"
import { createLoginCredentials, createRevokeToken, logoutEnum } from "../../utils/security/token.security"
import { Types, UpdateQuery } from "mongoose"
import { HUserDocument, IUser, RoleEnum, UserModel } from "../../database/model/User.model"
import { UserRepository } from "../../database/repository/user.repository"
import { JwtPayload } from "jsonwebtoken"
import { createPresignedUploadLink, deleteFiles, deleteFolderByPrefix, uploadFiles } from "../../utils/multer/s3.config"
import { storageEnum } from "../../utils/multer/cloud.multer"
import { BadRequest, ForbiddenException, NotFoundException } from "../../utils/response/error.response"
import { s3Event } from "../../utils/multer/s3.event"
 
class UserService{
  private userModel = new UserRepository(UserModel)
  //private tokenModel = new TokenRepository(TokenModel)
  constructor(){}

  profile = async (req:Request, res:Response):Promise<Response>=>{
    return res.json({message:"done",
      data:{
        user:req.user?._id,
        decoded: req.decoded?.iat,
      },

  })
  }

  profileImage = async (req:Request, res:Response):Promise<Response>=>{
  /*  const Key= await uploadLargeFile({
      storageApproach:storageEnum.disk,
      file:req.file as Express.Multer.File,
       path: `users/${req.decoded?._id}`
    })
       return res.json({
      message:"done",
      data:{
        Key
      }
    })*/
   const {contentType, originalname}:
   {contentType:string, originalname: string}
   = req.body;
   const {url , key} = await createPresignedUploadLink({
    contentType,
    originalname,
    path:`users/${req.decoded?._id}`,
   })
   const user = await this.userModel.findOneAndUpdate({
    id: req.decoded?._id,
    update:{
      profileImage: key,
      tempProfileImage: req.user?.profileImage,
    }
   })
   if (!user) {
    throw new BadRequest("fail to update user profile image")
   }
   s3Event.emit("trackFileUpload",{
    Key:key,
    userId: req.decoded?._id,
     expiresIn:30000,
      oldKey:req.user?.profileImage
    })
   return res.json({
    message:"done",
    data:{
     user
    }
   })
  }

   profileCoverImage = async (req:Request, res:Response):Promise<Response>=>{
    const urls= await uploadFiles({
      storageApproach:storageEnum.disk,
      files:req.files as Express.Multer.File[],
       path: `users/${req.decoded?._id}/cover`,
       useLarge:true,
    })
    const user = await this.userModel.findOneAndUpdate({
      id:req.user?._id as Types.ObjectId,
      update:{
        coverImage: urls,
      },
      options:{
        new: false,
      }
    })
    if (user?.coverImage?.length) {
      await deleteFiles({urls:user.coverImage})
    }
    return res.json({
      message:"done",
      data:{
        urls
      }
    })
  }



  logout = async (req:Request, res:Response):Promise<Response>=>{
    const{flag}:ILogoutDTto = req.body
    let statusCode :number=200
    const update:UpdateQuery<IUser>={}
    switch (flag) {
      case logoutEnum.all:
        update.changeCredentialsTime= new Date()
        break;
    
      default:
         await createRevokeToken(req.decoded as JwtPayload)

        statusCode=201;
        break;
    }
    await this.userModel.updateOne({
      filter:{_id:req.decoded?._id},
      update,
    })
    return res.status(statusCode).json({message:"done" })
  }

  refreshToken = async (req:Request, res:Response):Promise<Response>=>{
    const  credentials = await createLoginCredentials(req.user as HUserDocument);
    await createRevokeToken(req.decoded as JwtPayload)
  return res.status(201).json({message:"done", data:{credentials}})
  };
  freezeAccount = async(req:Request, res:Response):Promise<Response>=>{
    const {userId} = req.params;

    if (userId && req.user?.role != RoleEnum.admin) {
      throw new ForbiddenException("not authorized account")
    }
    const user = await this.userModel.updateOne({
      filter:{
        _id: userId || req.decoded?._id,
        freezedAt: {$exists: false},
      },
      update:{
        freezedAt: new Date(),
        freezedBy: req.user?._id,
        changeCredentialsTime: new Date(),
        $unset: {restoredAt:1, restoredBy: 1}
      }
    })
    if (!user.matchedCount) {
      throw new NotFoundException("fail to freeze this account")
    }
    return res.json({message:"done"})
  }
   hardDelete = async(req:Request, res:Response):Promise<Response>=>{
    const {userId} = req.params;
 
    const user = await this.userModel.deleteOne({
      filter:{
        _id: userId  ,
        freezedAt: {$exists: true},
      },
     
    })
    if (!user.deletedCount) {
      throw new NotFoundException("fail to delete this account")
    }
    await deleteFolderByPrefix({path:`users/${userId}`})
    return res.json({message:"done"})
  }
}
export default new UserService();   
   