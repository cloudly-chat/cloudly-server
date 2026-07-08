# Cloudly Chat Server

This is the tiny backend that powers [**cloudly.cc**](https://cloudly.cc).

## What Is Cloudly?

**Cloudly** is a lightweight, anonymous chat space designed for fun, creativity, and simple communication. It requires **no accounts** and **no personal info**.

## Anonymous Chat Features

Cloudly provides a quiet space for:

- talking to strangers anonymously  
- venting about daily life  
- sharing thoughts without needing a username  

Because Cloudly doesn't link messages to specific users, it encourages open and honest expression.

## Privacy Characteristics

Cloudly aims to keep the environment as private as possible:

- no login or registration
- no tracking or analytics
- no visible identifiers
- messages are not bound to user identity

For users who want extra privacy, standard tools such as **VPNs** or **TOR** can also be used.

## Technology

Cloudly's backend is a small server built with the **Bun** JavaScript runtime. It handles basic request routing and message handling. There is no database layer or long-term storage; message data lives exclusively in memory for the duration of the server process.

## Getting Started

Install dependencies:

```bash
bun install
```

Run the server:

```bash
bun run src/server.ts
```

## Website

Cloudly is available at:

https://cloudly.cc

It provides a simple, anonymous place to write, vent, or express yourself with minimal friction.
