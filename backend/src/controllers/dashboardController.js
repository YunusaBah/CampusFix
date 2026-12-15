import dashboardService from "../services/dashboardService.js";
import { sendSuccess } from "../utils/apiResponse.js";

export const createDashboardController = (service = dashboardService) => ({
  getSummary: async (req, res) => sendSuccess(res, {
    message: "Dashboard summary retrieved successfully",
    data: { dashboard: await service.getSummary(req.user) },
  }),
});

const dashboardController = createDashboardController();
export default dashboardController;
