import userManagementService from "../services/userManagementService.js";
import { sendSuccess } from "../utils/apiResponse.js";
export const createUserManagementController = (service = userManagementService) => ({
  list: async (req, res) => {
    const result = await service.list(req.validatedQuery);
    return sendSuccess(res, { message: "Users retrieved successfully",
      data: { users: result.users }, meta: result.pagination });
  },
  getById: async (req, res) => sendSuccess(res, {
    message: "User retrieved successfully",
    data: { user: await service.getById(req.validatedParams.id) },
  }),
  update: async (req, res) => sendSuccess(res, {
    message: "User account updated successfully",
    data: { user: await service.update(req.validatedParams.id, req.body, req.user) },
  }),
});
const userManagementController = createUserManagementController();
export default userManagementController;
