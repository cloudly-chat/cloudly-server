import { Hono } from "hono";
import { upgradeWebSocket, websocket } from "hono/bun";
import { nanoid } from "nanoid";
import {
  type Message,
  type IncomingMessage,
  anonymizeIP,
  canSendMessage,
  parseImageCommand,
} from "./utils.ts";

import { Client } from "./client.ts";
import { Channel } from "./channel.ts";
import {
  HEARTBEAT_INTERVAL,
  MAX_MESSAGE_LENGTH,
  SERVER_PORT,
} from "./constants.ts";

const app = new Hono();
const channel = new Channel();

app.get(
  "/api/websocket",
  upgradeWebSocket((c) => {
    const ipHash = anonymizeIP(c.req.header("cf-connecting-ip") ?? "");
    const client = new Client();

    return {
      onOpen(event, ws) {
        (ws.raw as Bun.ServerWebSocket).subscribe("ping");
        client.setWs(ws);

        const onlineCount = channel.addClient(client);

        client.send("connected", {
          history: channel.history.getLast(10),
        });

        channel.broadcast("onlineCount", { count: onlineCount });
      },
      onClose(event, ws) {
        (ws.raw as Bun.ServerWebSocket).unsubscribe("ping");
        const onlineCount = channel.removeClient(client);
        channel.broadcast("onlineCount", { count: onlineCount });
      },
      onMessage(event, ws) {
        if (typeof event.data !== "string") return;

        let msg: IncomingMessage;
        try {
          msg = JSON.parse(event.data);
        } catch (e) {
          return;
        }

        if (typeof msg?.t !== "string") return;

        switch (msg.t) {
          case "message": {
            if (typeof msg?.d?.text !== "string") return;

            const text = msg.d.text.trim();
            if (!text || text.length > MAX_MESSAGE_LENGTH) return;

            const message: Message = {
              id: nanoid(),
              createdAt: Date.now(),
              userId: client.id,
              color: client.getColor(),
              text,
            };

            if (text.startsWith("/image ")) {
              const result = parseImageCommand(text);
              if (!result.ok) {
                client.send("error", { message: result.error });
                return;
              }
              message.type = "image";
              message.text = result.url;
            }

            // Rate limiting
            if (canSendMessage(ipHash, message.text)) {
              channel.history.add(message);
              channel.broadcast("message", message);
            } else {
              client.send("message", message);
            }
          }
        }
      },
    };
  }),
);

const server = Bun.serve({
  port: SERVER_PORT,
  fetch: app.fetch,
  websocket,
});

console.log("🔥 Server running on " + server.url);

setInterval(() => {
  server.publish("ping", JSON.stringify({ t: Date.now() }));
}, HEARTBEAT_INTERVAL);
