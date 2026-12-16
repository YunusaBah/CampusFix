import issueService from "../services/issueService.js";
import { sendSuccess } from "../utils/apiResponse.js";

export const createIssueController = (service = issueService) => ({
  create: async (req, res) => sendSuccess(res, { statusCode: 201, message: "Issue submitted successfully", data: { issue: await service.create(req.body, req.user) } }),
  list: async (req, res) => {
    const result = await service.list(req.user, req.validatedQuery);
    return sendSuccess(res, { message: "Issues retrieved successfully", data: { issues: result.issues }, meta: result.pagination });
  },
  getById: async (req, res) => sendSuccess(res, { message: "Issue retrieved successfully", data: { issue: await service.getById(req.validatedParams.id, req.user) } }),
  update: async (req, res) => sendSuccess(res, { message: "Issue updated successfully", data: { issue: await service.update(req.validatedParams.id, req.body, req.user) } }),
  remove: async (req, res) => { await service.remove(req.validatedParams.id, req.user); return sendSuccess(res, { message: "Issue deleted successfully", data: null }); },
  assign: async (req, res) => sendSuccess(res, { message: "Issue assigned successfully", data: { issue: await service.assign(req.validatedParams.id, req.body.assignedTo, req.user, req.body.note) } }),
  assignmentWorkload: async (_req, res) => sendSuccess(res, { message: "Maintenance workload retrieved successfully", data: { staff: await service.assignmentWorkload() } }),
  updateStatus: async (req, res) => sendSuccess(res, { message: "Issue status updated successfully", data: { issue: await service.updateStatus(req.validatedParams.id, req.body, req.user) } }),
});
const issueController = createIssueController();
export default issueController;
