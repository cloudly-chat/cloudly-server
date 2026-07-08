import { type Message } from "./utils";
import { Client } from "./client";
import { MAX_MESSAGE_AGE, MAX_MESSAGE_HISTORY } from "./constants";

export class MessageHistory {
  private buffer: Message[] = [];
  private limit: number;

  constructor(limit: number) {
    this.limit = limit;
  }

  add(msg: Message) {
    while (this.buffer.length >= this.limit) {
      this.buffer.shift();
    }
    this.buffer.push(msg);
  }

  getLast(n: number) {
    const now = Date.now();
    const result: Message[] = [];
    for (const m of this.buffer.slice(-n)) {
      if (now - m.createdAt < MAX_MESSAGE_AGE) {
        result.push(m);
        if (result.length >= n) {
          break;
        }
      }
    }
    return result;
  }
}

export class Channel {
  clients = new Map<string, Client>();
  history = new MessageHistory(MAX_MESSAGE_HISTORY);

  constructor() {}

  addClient(client: Client): number {
    this.clients.set(client.id, client);
    return this.clients.size;
  }

  removeClient(client: Client): number {
    this.clients.delete(client.id);
    return this.clients.size;
  }

  broadcast(type: string, data: Object) {
    const msg = JSON.stringify({ t: type, d: data });
    for (const client of this.clients.values()) {
      client.rawSend(msg);
    }
  }
}
