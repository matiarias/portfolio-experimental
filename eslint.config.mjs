import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const forbiddenButtonAttributes = new Set(["disabled", "aria-hidden", "tabIndex"]);
const forbiddenButtonEvent = /^on(Touch|Pointer|Mouse|Drag|Wheel)/;

const simpleButtons = {
  rules: {
    "simple-buttons": {
      meta: {
        type: "problem",
        docs: {
          description: "Keep interactive buttons plain: onClick only, with no inert attributes or gesture handlers",
        },
        schema: [],
        messages: {
          forbidden:
            "{{name}} on <button> overloads a native control. Keep buttons minimal; see AGENTS.md and design.md.",
        },
      },
      create(context) {
        return {
          JSXOpeningElement(node) {
            if (node.name.type !== "JSXIdentifier" || node.name.name !== "button") return;
            for (const attribute of node.attributes) {
              if (attribute.type !== "JSXAttribute" || attribute.name.type !== "JSXIdentifier") continue;
              const name = attribute.name.name;
              if (!forbiddenButtonAttributes.has(name) && !forbiddenButtonEvent.test(name)) continue;
              context.report({ node: attribute, messageId: "forbidden", data: { name } });
            }
          },
        };
      },
    },
  },
};

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    plugins: { local: simpleButtons },
    rules: { "local/simple-buttons": "error" },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
