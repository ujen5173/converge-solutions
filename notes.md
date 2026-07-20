Perform a complete codebase cleanup and review.

Remove all unnecessary comments, keeping only those that explain non-obvious business logic or complex implementations.

Convert all components to the arrow function pattern:

const Component = () => { ... };

export default Component;

instead of:

export default function Component() { ... }
Remove all unused code, including imports, variables, functions, files, and dead code paths.
Verify that the frontend and CMS/backend are fully synchronized. Ensure all APIs, data models, types, endpoints, and configurations match the frontend implementation, and fix any inconsistencies.
Perform a comprehensive security audit. Identify and fix vulnerabilities, insecure patterns, missing validation, authorization issues, exposed secrets, injection risks, XSS/CSRF risks, file upload issues, and any other potential security loopholes.
Refactor where appropriate to improve readability, maintainability, and consistency without changing existing functionality.
Ensure the project builds successfully, passes type checking and linting, and that no existing features are broken after the changes.
