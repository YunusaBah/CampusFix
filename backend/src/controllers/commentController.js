import commentService from "../services/commentService.js";
import { sendSuccess } from "../utils/apiResponse.js";

export const createCommentController = (service = commentService) => ({
  listByIssue: async (req, res) => {
    const result = await service.listByIssue(
      req.validatedParams.issueId,
      req.user,
      req.validatedQuery,
    );
    return sendSuccess(res, {
      message: "Issue comments retrieved successfully",
      data: { comments: result.comments },
      meta: result.pagination,
    });
  },
  create: async (req, res) => sendSuccess(res, {
    statusCode: 201,
    message: "Comment added successfully",
    data: { comment: await service.create(req.validatedParams.issueId, req.body, req.user) },
  }),
  update: async (req, res) => sendSuccess(res, {
    message: "Comment updated successfully",
    data: { comment: await service.update(req.validatedParams.id, req.body, req.user) },
  }),
  remove: async (req, res) => {
    await service.remove(req.validatedParams.id, req.user);
    return sendSuccess(res, { message: "Comment deleted successfully", data: null });
  },
});

const commentController = createCommentController();
export default commentController;
