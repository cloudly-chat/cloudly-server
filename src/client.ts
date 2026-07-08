import type { WSContext } from "hono/ws";
import { nanoid } from "nanoid";
import { type Message, getRandomColor } from "./utils.ts";

export class Client {
  id = nanoid();
  private ws!: WSContext<any>;
  private color = getRandomColor();
  private lastColorChange = Date.now();

  constructor() {}

  setWs(ws: WSContext<any>) {
    this.ws = ws;
  }

  rawSend(msg: string) {
    if (!msg) return;
    if (this.ws?.readyState !== WebSocket.OPEN) return;
    this.ws.send(msg, { compress: false });
  }

  send(t: string, d: Object) {
    if (this.ws?.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ t, d }), { compress: false });
  }

  getColor() {
    const INTERVAL = 15 * 60_000;
    if (Date.now() - this.lastColorChange >= INTERVAL) {
      const lastColor = this.color;
      while (this.color === lastColor) {
        this.color = getRandomColor();
      }
      this.lastColorChange = Date.now();
    }
    return this.color;
  }
}
