import { createHash } from "crypto";

export type Message = {
  id: string;
  type?: "text" | "image";
  createdAt: number;
  userId: string;
  color: string;
  text: string;
};

export type IncomingMessage = {
  t: "message";
  d: { text: string };
};

export function anonymizeIP(ip: string): string {
  const salt = process.env.IP_HASH_SALT;
  if (!salt) {
    throw new Error("Environment variable IP_HASH_SALT is not defined");
  }
  return createHash("sha256")
    .update(salt + ip)
    .digest("base64");
}

const COLOR_LIST =
  "#f7768e #9ece6a #e0af68 #7aa2f7 #bb9af7 #7dcfff #a9b1d6 #3498db".split(" ");

export function getRandomColor(): string {
  return COLOR_LIST[Math.floor(Math.random() * COLOR_LIST.length)]!;
}

export function parseImageCommand(
  text: string,
): { ok: true; url: string } | { ok: false; error: string } {
  const raw = text.slice(7).trim();
  if (!raw) {
    return { ok: false, error: "No URL provided." };
  }

  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return { ok: false, error: "Invalid URL." };
  }

  if (url.protocol !== "https:") {
    return { ok: false, error: "URL must use HTTPS." };
  }

  const hostname = url.hostname.toLowerCase();
  const blockedHosts = ["localhost", "127.0.0.1", "0.0.0.0"];
  if (blockedHosts.includes(hostname) || hostname.endsWith(".local")) {
    return { ok: false, error: "Blocked host." };
  }

  const allowedExt = [".png", ".jpg", ".jpeg", ".gif", ".webp", ".avif"];
  if (!allowedExt.some((ext) => url.pathname.toLowerCase().endsWith(ext))) {
    return { ok: false, error: "Unsupported image type." };
  }

  return { ok: true, url: url.toString() };
}

type RateLimiterData = {
  lastMessageContent: string;
  lastMessageTs: number;
  identicalMessageCounter: number;
  recentMessages: number[];
};

// TODO: needs periodic cleanup
const MessageRateLimiters: Record<string, RateLimiterData> = {};

export function canSendMessage(ipHash: string, messageContent: string) {
  const now = Date.now();
  let data = MessageRateLimiters[ipHash];
  if (!data) {
    data = MessageRateLimiters[ipHash] = {
      lastMessageContent: "",
      lastMessageTs: 0,
      identicalMessageCounter: 0,
      recentMessages: [],
    };
  }

  data.recentMessages = data.recentMessages.filter((ts) => now - ts < 8_000);
  if (data.recentMessages.length >= 5) {
    return false;
  }

  const isIdentical = messageContent === data.lastMessageContent;

  if (isIdentical) {
    if (now - data.lastMessageTs < 3000) {
      return false;
    }

    data.identicalMessageCounter += 1;

    if (
      data.identicalMessageCounter >= 5 &&
      now - data.lastMessageTs < 30_000
    ) {
      return false;
    }
  } else {
    data.identicalMessageCounter = 0;
  }

  data.lastMessageContent = messageContent;
  data.lastMessageTs = now;
  data.recentMessages.push(now);

  return true;
}
