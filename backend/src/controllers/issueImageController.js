import issueImageService from "../services/issueImageService.js";
import {sendSuccess} from "../utils/apiResponse.js";
export const createIssueImageController=(service=issueImageService)=>({
  upload:async(req,res)=>{
    const issue=await service.upload(req.validatedParams.id,{buffer:req.body,contentType:req.get("content-type")},req.user);
    return sendSuccess(res,{message:"Issue image uploaded successfully",data:{image:issue.image}});
  },
  remove:async(req,res)=>{
    await service.remove(req.validatedParams.id,req.user);
    return sendSuccess(res,{message:"Issue image removed successfully",data:null});
  },
});
const issueImageController=createIssueImageController();
export default issueImageController;
