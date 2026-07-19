// jest.config.js
module.exports = {
  testEnvironment: "node",
  coveragePathIgnorePatterns: [
    "/node_modules/",
    "/tests/"
  ],
  collectCoverageFrom: [
    "**/*.js",
    "!index.js",
    "!config/database.js"
  ],
  setupFilesAfterEnv: ["<rootDir>/tests/setup.js"]
};
