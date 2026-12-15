import "dotenv/config";
import mongoose from "mongoose";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import initialAdminProvisioningService from "../src/services/initialAdminProvisioningService.js";

const readHiddenInput = async (label) => {
  const input = process.stdin;

  if (!input.isTTY || typeof input.setRawMode !== "function") {
    throw new Error("Run this command in an interactive terminal so the password can be entered without echo.");
  }

  return new Promise((resolveInput, rejectInput) => {
    let value = "";
    let settled = false;

    process.stdout.write(label);
    input.setRawMode(true);
    input.resume();

    const cleanup = () => {
      input.removeListener("data", onData);
      input.setRawMode(false);
      input.pause();
      process.stdout.write("\n");
    };

    const finish = (error) => {
      if (settled) return;
      settled = true;
      cleanup();
      if (error) rejectInput(error);
      else resolveInput(value);
    };

    const onData = (chunk) => {
      const characters = chunk.toString("utf8");
      for (const character of characters) {
        if (character === "\u0003") {
          finish(new Error("Administrator provisioning was cancelled."));
          return;
        }
        if (character === "\r" || character === "\n") {
          finish();
          return;
        }
        if (character === "\u007f" || character === "\b") {
          value = Array.from(value).slice(0, -1).join("");
          continue;
        }
        if (character >= " " && character !== "\u001b") value += character;
      }
    };

    input.on("data", onData);
  });
};

const main = async () => {
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is missing. Configure the backend/.env file first.");
  }

  console.log("\nCampusFix — one-time initial administrator setup");
  console.log("Account: admincampusfix@utg.edu.gm");
  console.log("The password is entered privately and is never displayed.\n");

  const name = "CampusFix Administrator";
  const password = await readHiddenInput("Create administrator password: ");
  const confirmation = await readHiddenInput("Confirm administrator password: ");

  if (password !== confirmation) {
    throw new Error("The passwords do not match. No account was created.");
  }

  await mongoose.connect(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 10000,
    maxPoolSize: 2,
    minPoolSize: 0,
  });

  try {
    await initialAdminProvisioningService.provision({ name, password });
    console.log("\nInitial administrator created successfully.");
    console.log("Email: admincampusfix@utg.edu.gm");
    console.log("Sign in through the CampusFix login page and change the password if your security policy requires it.");
  } finally {
    await mongoose.disconnect();
  }
};

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(async (error) => {
    // Do not print submitted credentials or raw database connection details.
    console.error(`\nAdministrator setup failed: ${error.name === "AppError" ? error.message : "Check your terminal, backend environment and MongoDB Atlas connection."}`);
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect().catch(() => {});
    }
    process.exitCode = 1;
  });
}
