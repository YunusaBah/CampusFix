import mongoose from "mongoose";
import Issue from "../models/Issue.js";
import AppError from "../utils/AppError.js";
import cloudinaryService,{detectImageType} from "./cloudinaryService.js";

const idOf=(value)=>String(value?._id??value?.id??value);
export const createIssueImageService=({issueModel=Issue,imageStorage=cloudinaryService}={})=>{
  const ensureId=(id)=>{if(!mongoose.isValidObjectId(id)) throw new AppError("The supplied issue identifier is invalid",400,"INVALID_IDENTIFIER");};
  const editableIssue=async(id,user)=>{
    ensureId(id);
    const issue=await issueModel.findById(id);
    if(!issue) throw new AppError("Issue was not found",404,"ISSUE_NOT_FOUND");
    const owner=user.role==="student" && idOf(issue.reportedBy)===idOf(user) && issue.status==="pending";
    if(user.role!=="admin" && !owner) throw new AppError("You cannot change the image for this issue",403,"FORBIDDEN");
    return issue;
  };
  const upload=async(id,{buffer,contentType},user)=>{
    const issue=await editableIssue(id,user);
    const mimeType=String(contentType??"").split(";")[0].trim().toLowerCase();
    if(!Buffer.isBuffer(buffer)||!buffer.length) throw new AppError("Send the image file as the raw request body",400,"IMAGE_REQUIRED");
    if(buffer.length>5*1024*1024) throw new AppError("Image exceeds the 5 MB upload limit",413,"PAYLOAD_TOO_LARGE");
    if(detectImageType(buffer)!==mimeType) throw new AppError("Only valid JPEG, PNG and WebP images are accepted",415,"UNSUPPORTED_IMAGE_TYPE");
    const previous=issue.image;
    const uploaded=await imageStorage.uploadImage({buffer,mimeType,issueId:idOf(issue)});
    issue.image=uploaded;
    try { await issue.save(); }
    catch(error) {
      try { await imageStorage.deleteAsset(uploaded.publicId); }
      catch(cleanupError) { console.error("Failed to clean up unreferenced Cloudinary upload:",cleanupError.message); }
      throw error;
    }
    if(previous?.publicId) {
      try { await imageStorage.deleteAsset(previous.publicId); }
      catch(error) { console.error("Failed to remove replaced Cloudinary image:",error.message); }
    }
    return issue;
  };
  const remove=async(id,user)=>{
    const issue=await editableIssue(id,user);
    if(!issue.image) return issue;
    const previous=issue.image;
    issue.image=null;
    await issue.save();
    try { await imageStorage.deleteAsset(previous.publicId); }
    catch(error) { console.error("Failed to remove Cloudinary image after database update:",error.message); }
    return issue;
  };
  return Object.freeze({upload,remove});
};
const issueImageService=createIssueImageService();
export default issueImageService;
