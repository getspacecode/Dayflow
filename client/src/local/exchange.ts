import { getOperationName, makeErrorResult, makeResult, type Exchange } from "urql";
import { filter, fromPromise, merge, mergeMap, pipe, share } from "wonka";
import { isLocalMode } from "./mode";
import { executeLocalOperation } from "./resolver";

const REMOTE_OPERATIONS = new Set([
  "Login",
  "Register",
  "ForgotPassword",
  "ResetPassword",
  "ResendVerification",
  "CloudLogin",
  "CloudRegister",
  "CloudMe",
  "CloudLogout",
  "CloudDeleteAccount",
  "Workspaces",
  "CreateWorkspace",
  "RenameWorkspace",
  "DeleteWorkspace",
  "InviteWorkspaceMember",
  "AcceptWorkspaceInvite",
  "UpdateWorkspaceMemberRole",
  "RemoveWorkspaceMember",
  "CloudDevices",
  "RegisterCloudDevice",
  "VcsPull",
  "VcsPush",
]);

function shouldHandleLocally(name: string) {
  if (REMOTE_OPERATIONS.has(name)) return false;
  if (name.startsWith("Sync")) return false;
  return isLocalMode();
}

export const localExchange: Exchange = ({ forward }) => (ops$) => {
  const sharedOps$ = pipe(ops$, share);

  return merge([
    pipe(
      sharedOps$,
      filter((operation) => {
        const name = getOperationName(operation.query) ?? "";
        return !shouldHandleLocally(name);
      }),
      forward,
    ),
    pipe(
      sharedOps$,
      filter((operation) => {
        const name = getOperationName(operation.query) ?? "";
        return shouldHandleLocally(name);
      }),
      mergeMap((operation) => {
        const name = getOperationName(operation.query) ?? "";
        return fromPromise(
          executeLocalOperation(
            operation.kind,
            name,
            (operation.variables ?? {}) as Record<string, any>,
          )
            .then((data) => makeResult(operation, { data }))
            .catch((error: unknown) =>
              makeErrorResult(
                operation,
                error instanceof Error ? error : new Error(String(error)),
              ),
            ),
        );
      }),
    ),
  ]);
};
