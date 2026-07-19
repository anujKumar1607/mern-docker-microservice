jest.mock("../middleware/auth", () => {
  return {
    authMiddleware: (req, res, next) => {
      // Fake authenticated user for tests
      req.user = { id: "mockUserId", role: "admin" };
      req.token = "mockToken";
      next();
    }
  };
})