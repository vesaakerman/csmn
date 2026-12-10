// Run only on a trusted administrator's computer. Never import into the app.
import { createClient } from "@supabase/supabase-js";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";
import { randomUUID } from "node:crypto";

const mode = process.argv[2];
if (process.argv.includes("--help")) {
  console.log(
    "npm run member:create — create a member with a temporary password\nnpm run member:reset — set a temporary password for an existing member by user ID\nRequires local SUPABASE_ADMIN_KEY. Passwords are prompted without echo.",
  );
  process.exit(0);
}
if (!["create", "reset"].includes(mode))
  throw new Error("Choose create or reset. Use --help for instructions.");
if (!process.stdin.isTTY)
  throw new Error(
    "Run interactively in Terminal; passwords must not be passed as command arguments.",
  );
if (existsSync(".env.local")) loadEnvFile(".env.local");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_ADMIN_KEY;
if (!url || !key)
  throw new Error(
    "Set NEXT_PUBLIC_SUPABASE_URL and server-only SUPABASE_ADMIN_KEY in .env.local.",
  );
const db = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});
let muted = false;
const output = new Writable({
  write(chunk, encoding, callback) {
    if (!muted) process.stdout.write(chunk, encoding);
    callback();
  },
});
const prompt = createInterface({
  input: process.stdin,
  output,
  terminal: true,
});
async function hidden(label) {
  process.stdout.write(label);
  muted = true;
  try {
    return await prompt.question("");
  } finally {
    muted = false;
    process.stdout.write("\n");
  }
}
try {
  console.log(`Project: ${new URL(url).hostname}`);
  console.log("Apply the password_accounts migration before using this tool.");
  let id, email, first, last, metadata;
  if (mode === "reset") {
    id = (
      await prompt.question(
        "Member user ID (from Supabase Authentication → Users): ",
      )
    ).trim();
    if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id))
      throw new Error("Enter a valid user ID.");
    const result = await db.auth.admin.getUserById(id);
    if (result.error || !result.data.user)
      throw new Error(
        "Could not find that member. Check the user ID and administrator key.",
      );
    email = result.data.user.email;
    metadata = result.data.user.app_metadata;
  } else {
    email = (await prompt.question("Member email: ")).trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      throw new Error("Enter a valid email address.");
    first = (await prompt.question("First name: ")).trim();
    last = (await prompt.question("Last name: ")).trim();
    if (!first || first.length > 80 || last.length > 80)
      throw new Error(
        "Enter a first name; names must be at most 80 characters.",
      );
  }
  const password = await hidden(
    "Temporary password (at least 12 characters): ",
  );
  const confirm = await hidden("Repeat temporary password: ");
  if (password.length < 12 || password !== confirm)
    throw new Error("Passwords must match and have at least 12 characters.");
  if (
    (
      await prompt.question(
        `${mode === "create" ? "Create account" : "Reset password"} for ${email}? Type yes: `,
      )
    ).trim() !== "yes"
  ) {
    console.log("Cancelled. No account changed.");
  } else {
    const app_metadata = {
      ...metadata,
      password_change_required: true,
      password_setup_id: randomUUID(),
    };
    const result =
      mode === "create"
        ? await db.auth.admin.createUser({
            email,
            password,
            email_confirm: true,
            app_metadata,
            user_metadata: { first_name: first, last_name: last },
          })
        : await db.auth.admin.updateUserById(id, {
            password,
            email_confirm: true,
            app_metadata,
          });
    if (result.error) throw new Error(result.error.message);
    console.log(
      `Account ${mode === "create" ? "created" : "reset"}: ${result.data.user.id}. Give the temporary password to the member privately. They must choose a new password at sign-in.`,
    );
  }
} catch (error) {
  console.error(
    error instanceof Error ? error.message : "Account operation failed.",
  );
  process.exitCode = 1;
} finally {
  prompt.close();
}
