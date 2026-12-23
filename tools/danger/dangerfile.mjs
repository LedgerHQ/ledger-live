import validateCodeownersFirst from "./validation/codeowners-first.ts";
import validateCommits from "./validation/commits.ts";
import validateCommitSignatures from "./validation/commit-signatures.ts";
import validateDependencyChecks from "./validation/dependency-checks.ts";
import validateLegacyScore from "./validation/legacy-score.ts";
import validateNodeModulesSize from "./validation/node-modules-size.ts";
import validatePrTitle from "./validation/pr-title.ts";
import validateSmokeTag from "./validation/smoke-tag.ts";
import validateWorkflowSync from "./validation/workflow-sync.ts";

schedule(validatePrTitle);
schedule(validateCommits);
schedule(validateCommitSignatures);
schedule(validateNodeModulesSize);
schedule(validateDependencyChecks);
schedule(validateLegacyScore);
schedule(validateSmokeTag);
schedule(validateCodeownersFirst);
schedule(validateWorkflowSync);
