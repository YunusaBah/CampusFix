import crypto from "node:crypto";
import { env } from "../config/environment.js";
import AppError from "../utils/AppError.js";

const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp"]);
const configured = (c) => Boolean(c.CLOUDINARY_CLOUD_NAME && c.CLOUDINARY_API_KEY && c.CLOUDINARY_API_SECRET);

export const createCloudinarySignature = (parameters, secret) => {
  const canonical = Object.entries(parameters).filter(([,v]) => v !== undefined && v !== null && v !== "")
    .sort(([a],[b]) => a.localeCompare(b)).map(([k,v]) => `${k}=${v}`).join("&");
  return crypto.createHash("sha1").update(canonical + secret).digest("hex");
};

export const detectImageType = (b) => {
  if (!Buffer.isBuffer(b)) return null;
  if (b.length >= 3 && b[0] === 255 && b[1] === 216 && b[2] === 255) return "image/jpeg";
  if (b.length >= 8 && b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) return "image/png";
  if (b.length >= 12 && b.toString("ascii",0,4) === "RIFF" && b.toString("ascii",8,12) === "WEBP") return "image/webp";
  return null;
};

export const createCloudinaryService = ({ configuration=env, fetchImpl=fetch, now=()=>Math.floor(Date.now()/1000), createId=()=>crypto.randomUUID() }={}) => {
  const ensureConfigured = () => {
    if (!configured(configuration)) throw new AppError("Image storage is not configured on this server",503,"IMAGE_STORAGE_UNAVAILABLE");
  };
  const request = async (endpoint, form) => {
    let response;
    try {
      response = await fetchImpl(`https://api.cloudinary.com/v1_1/${encodeURIComponent(configuration.CLOUDINARY_CLOUD_NAME)}/image/${endpoint}`,{method:"POST",body:form});
    } catch {
      throw new AppError("Image storage could not be reached. Please try again.",502,"IMAGE_STORAGE_FAILED");
    }
    const result = await response.json().catch(()=>({}));
    if (!response.ok) throw new AppError("Cloudinary could not complete the image operation",502,"IMAGE_STORAGE_FAILED");
    return result;
  };
  const uploadImage = async ({buffer,mimeType,issueId}) => {
    ensureConfigured();
    if (!Buffer.isBuffer(buffer) || !buffer.length) throw new AppError("Choose a non-empty image file to upload",400,"IMAGE_REQUIRED");
    if (!ALLOWED.has(mimeType) || detectImageType(buffer)!==mimeType) throw new AppError("Only valid JPEG, PNG and WebP images are accepted",415,"UNSUPPORTED_IMAGE_TYPE");
    if (buffer.length>5*1024*1024) throw new AppError("Image exceeds the 5 MB upload limit",413,"PAYLOAD_TOO_LARGE");
    const timestamp=now();
    const publicId=`${issueId}-${createId()}`;
    const params={folder:"campusfix/issues",public_id:publicId,timestamp};
    const form=new FormData();
    form.append("file",new Blob([buffer],{type:mimeType}),publicId);
    form.append("api_key",configuration.CLOUDINARY_API_KEY);
    form.append("timestamp",String(timestamp));
    form.append("folder",params.folder);
    form.append("public_id",publicId);
    form.append("signature",createCloudinarySignature(params,configuration.CLOUDINARY_API_SECRET));
    const result=await request("upload",form);
    if (typeof result.public_id!=="string" || typeof result.secure_url!=="string") throw new AppError("Cloudinary returned an invalid image response",502,"IMAGE_STORAGE_FAILED");
    let url;
    try { url=new URL(result.secure_url); } catch { throw new AppError("Cloudinary returned an invalid image URL",502,"IMAGE_STORAGE_FAILED"); }
    if (url.protocol!=="https:" || url.hostname!=="res.cloudinary.com") throw new AppError("Cloudinary returned an untrusted image URL",502,"IMAGE_STORAGE_FAILED");
    return {url:url.toString(),publicId:result.public_id};
  };
  const deleteAsset = async (publicId) => {
    ensureConfigured();
    if (typeof publicId!=="string" || !publicId.trim()) throw new AppError("A stored image identifier is required",400,"INVALID_IMAGE_IDENTIFIER");
    const timestamp=now();
    const params={public_id:publicId,timestamp,invalidate:true};
    const form=new FormData();
    form.append("public_id",publicId);
    form.append("timestamp",String(timestamp));
    form.append("invalidate","true");
    form.append("api_key",configuration.CLOUDINARY_API_KEY);
    form.append("signature",createCloudinarySignature(params,configuration.CLOUDINARY_API_SECRET));
    const result=await request("destroy",form);
    if (!["ok","not found"].includes(result.result)) throw new AppError("Cloudinary could not delete the image",502,"IMAGE_STORAGE_FAILED");
    return result;
  };
  return Object.freeze({uploadImage,deleteAsset});
};
const cloudinaryService=createCloudinaryService();
export default cloudinaryService;
