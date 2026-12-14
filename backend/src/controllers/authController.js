import authService from "../services/authService.js";
import { sendSuccess } from "../utils/apiResponse.js";

export const createAuthController = (service = authService) => ({
  register: async (req, res) => {
    const result = await service.register(req.body);
    return sendSuccess(res, {
      statusCode: 201,
      message: "Account registered successfully",
      data: result,
    });
  },

  login: async (req, res) => {
    const result = await service.login(req.body);
    return sendSuccess(res, {
      message: "Login successful",
      data: result,
    });
  },
});

const authController = createAuthController();
export default authController;
