import { initializePaddle } from "@paddle/paddle-js";
import type { Paddle, PaddleEventData } from "@paddle/paddle-js";

/* Loads Paddle.js once and opens its checkout over the app. */

let instance: Promise<Paddle> | null = null;
let onEvent: ((e: PaddleEventData) => void) | null = null;

async function load(): Promise<Paddle> {
  const environment = import.meta.env.VITE_PADDLE_ENV as string | undefined;
  const token = import.meta.env.VITE_PADDLE_CLIENT_TOKEN as string | undefined;

  // No defaults: better to stop than to use the wrong Paddle account
  if (environment !== "sandbox" && environment !== "production") {
    throw new Error('VITE_PADDLE_ENV must be "sandbox" or "production"');
  }
  if (!token) throw new Error("VITE_PADDLE_CLIENT_TOKEN is missing");
  if (token.startsWith("test_") !== (environment === "sandbox")) {
    throw new Error(`VITE_PADDLE_CLIENT_TOKEN isn't a ${environment} token`);
  }

  const paddle = await initializePaddle({
    environment,
    token,
    eventCallback: (e) => onEvent?.(e),
  });
  if (!paddle) throw new Error("Paddle.js didn't load");
  return paddle;
}

export function getPaddle(): Promise<Paddle> {
  instance ??= load().catch((e) => {
    instance = null; // so the next call tries again
    throw e;
  });
  return instance;
}

/** Resolves when the customer has paid, or has closed the checkout without paying. */
export async function openCheckout(
  transactionId: string,
  email: string,
): Promise<"paid" | "closed"> {
  const paddle = await getPaddle();
  return new Promise((resolve, reject) => {
    let loaded = false;
    onEvent = (e) => {
      const name = e.name as string | undefined;
      if (name === "checkout.loaded") loaded = true;
      if (name === "checkout.completed") {
        onEvent = null;
        resolve("paid");
        setTimeout(() => paddle.Checkout.close(), 0); // our cart shows the result
      } else if (name === "checkout.closed") {
        onEvent = null;
        resolve("closed");
      } else if (name === "checkout.error" && !loaded) {
        // Errors after it has loaded are shown inside the checkout itself
        onEvent = null;
        console.error("Paddle checkout error:", e);
        reject(new Error("Couldn't open the checkout. Please try again."));
      }
    };
    paddle.Checkout.open({
      transactionId,
      customer: { email },
      settings: { displayMode: "overlay", variant: "one-page" },
    });
  });
}
