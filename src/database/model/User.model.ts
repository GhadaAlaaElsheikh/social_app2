 
import {Types ,Schema, model, models, HydratedDocument} from "mongoose";
 


export enum GenderEnum{
  male="male",
  female="female"
}
export enum RoleEnum{
  user="user",
  admin="admin"
}
export enum providerEnum{
  google="google",
  system="system"
}
export interface IUser{
 _id:Types.ObjectId;

 firstName:string;
 lastName:string;
 username?:string;

 email:string;
 confirmEmailOtp?:string;
 confirmedAt?:Date;

 password:string;
 resetPasswordOtp?:string;
 changeCredentialsTime?:Date;

 phone?:string;
 address?:string;

 gender:GenderEnum;
 role: RoleEnum;
  provider: providerEnum;

  profileImage?: string;
  tempProfileImage?: string;
  coverImage?:string[];

  freezedAt?: Date,
freezedBy?: Types.ObjectId,
restoredAt?: Date,
restoredBy?: Types.ObjectId,

 createdAt:Date;
 updatedAt?:Date

}

const userSchema = new Schema<IUser>(
  {

 firstName:{type:String, required:true, minLength:2, maxLength:25},
 lastName: {type:String, required:true, minLength:2, maxLength:25},
  
 email: {type:String, required:true, unique:true},
 confirmEmailOtp: {type:String},
 confirmedAt: {type:Date},
 
 password:{
  type:String,
  required: function(){
    return this.provider === providerEnum.google ? false : true;
  }
 },
 resetPasswordOtp: {type:String},
 changeCredentialsTime :{type:Date},

 phone: {type:String},
 address: {type:String},

 profileImage:{type:String},
 coverImage:{type:String},

 gender:{type:String, enum:GenderEnum, default:GenderEnum.male},
 role:{type:String, enum:RoleEnum, default: RoleEnum.user},
provider:{
  type:String,
  enum: providerEnum,
  default: providerEnum.system
},
freezedAt:  Date,
freezedBy:  {type:Schema.Types.ObjectId, ref:"User"},
restoredAt:  Date,
restoredBy:{type: Schema.Types.ObjectId, ref:"User"},

  },
  {
    timestamps: true,
    toJSON:{virtuals:true},
    toObject:{virtuals:true}
  }
);

userSchema.virtual("username").set(function(value:String){
  const [firstName, lastName] = value.split(" ") || []
  this.set({firstName, lastName})
}).get(function(){
  return this.firstName + " " + this.lastName;
})

export const UserModel = models.User || model<IUser>("User", userSchema)
 export type HUserDocument = HydratedDocument<IUser>