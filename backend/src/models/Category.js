import mongoose from "mongoose";
const schema=new mongoose.Schema({
 name:{type:String,required:true,trim:true,minlength:2,maxlength:60},
 slug:{type:String,required:true,trim:true,lowercase:true,maxlength:70},
 description:{type:String,trim:true,maxlength:300,default:""},
 color:{type:String,trim:true,match:/^#[0-9a-fA-F]{6}$/,default:"#64748b"},
 icon:{type:String,trim:true,maxlength:50,default:"tag"},
 isActive:{type:Boolean,default:true,index:true},
 sortOrder:{type:Number,min:0,max:10000,default:0},
 createdBy:{type:mongoose.Schema.Types.ObjectId,ref:"User",required:true,immutable:true},
},{timestamps:true,versionKey:false});
const slugify=v=>v.toLowerCase().trim().normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
schema.pre("validate",function(){if(this.isModified("name")||!this.slug)this.slug=slugify(this.name);});
schema.index({slug:1},{unique:true});
schema.index({isActive:1,sortOrder:1,name:1});
export default mongoose.models.Category||mongoose.model("Category",schema);