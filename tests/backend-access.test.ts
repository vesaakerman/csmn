import { test } from "node:test";
import assert from "node:assert/strict";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getBackendAccess } from "../src/lib/backend-access";

function client(
  options: {
    role?: string | null;
    signedOut?: boolean;
    authError?: boolean;
    pendingPassword?: boolean;
    databaseError?: boolean;
    throwError?: boolean;
  } = {},
) {
  let queried = false;
  const db = {
    auth: {
      async getUser() {
        if (options.throwError) throw new Error("Unavailable");
        return {
          error: options.authError ? new Error("Invalid token") : null,
          data: {
            user: options.signedOut
              ? null
              : {
                  id: "verified-user",
                  // Neither editable metadata nor stale elevated JWT-style claims
                  // should override the role read from the database.
                  user_metadata: { role: "administrator" },
                  app_metadata: {
                    role: "administrator",
                    password_change_required: options.pendingPassword,
                  },
                },
          },
        };
      },
    },
    from(table: string) {
      queried = true;
      assert.equal(table, "profiles");
      return {
        select(columns: string) {
          assert.equal(columns, "role");
          return {
            eq(column: string, value: string) {
              assert.equal(column, "id");
              assert.equal(value, "verified-user");
              return {
                async maybeSingle() {
                  return {
                    data:
                      options.role === null
                        ? null
                        : { role: options.role ?? "user" },
                    error: options.databaseError
                      ? new Error("Database unavailable")
                      : null,
                  };
                },
              };
            },
          };
        },
      };
    },
  } as unknown as SupabaseClient;
  return { db, queried: () => queried };
}

test("Backend access uses verified identity and the current protected database role", async () => {
  assert.equal(
    await getBackendAccess(client({ role: "administrator" }).db),
    "allowed",
  );
  assert.equal(
    await getBackendAccess(client({ role: "user" }).db),
    "forbidden",
  );
  assert.equal(
    await getBackendAccess(client({ role: "owner" }).db),
    "forbidden",
  );
  assert.equal(await getBackendAccess(client({ role: null }).db), "forbidden");
});

test("Signed-out, invalid-token and password-setup sessions cannot reach the role query", async () => {
  for (const [options, expected] of [
    [{ signedOut: true }, "signed-out"],
    [{ authError: true }, "signed-out"],
    [{ pendingPassword: true, role: "administrator" }, "password-required"],
  ] as const) {
    const mock = client(options);
    assert.equal(await getBackendAccess(mock.db), expected);
    assert.equal(mock.queried(), false);
  }
});

test("Backend fails closed when authentication or the role lookup is unavailable", async () => {
  assert.equal(
    await getBackendAccess(client({ throwError: true }).db),
    "unavailable",
  );
  assert.equal(
    await getBackendAccess(
      client({ role: "administrator", databaseError: true }).db,
    ),
    "unavailable",
  );
});
