// eslint.config.cjs
const js = require("@eslint/js");
const nodePlugin = require("eslint-plugin-node");
const prettierConfig = require("eslint-config-prettier");

module.exports = [
  js.configs.recommended,
  {
    files: ["**/*.js"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "commonjs",
      globals: {
        process: "readonly",
        module: "readonly",
        require: "readonly"
      }
    },
    plugins: {
      node: nodePlugin
    },
    rules: {
      "no-unused-vars": "warn",
      "no-console": "off",
      "no-useless-escape": "off" // ✅ disables regex escape warnings
    }
  },
  prettierConfig
];
