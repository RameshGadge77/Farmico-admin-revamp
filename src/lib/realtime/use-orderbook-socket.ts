"use client";

import * as React from "react";
import { io, type Socket } from "socket.io-client";
import { z } from "zod";

import { env } from "@/env";
import { getAuthToken } from "@/lib/auth/session";

const orderbookEventSchema = z.object({
  productId: z.union([z.string(), z.number()]).transform(String),
  bids: z
    .array(z.object({ price: z.number(), quantity: z.number() }))
    .default([]),
  asks: z
    .array(z.object({ price: z.number(), quantity: z.number() }))
    .default([]),
});

export type OrderbookEvent = z.infer<typeof orderbookEventSchema>;
export type SocketStatus = "disabled" | "connecting" | "connected" | "disconnected" | "error";

export function useOrderbookSocket(productId?: string) {
  const [status, setStatus] = React.useState<SocketStatus>(
    env.NEXT_PUBLIC_WS_URL ? "connecting" : "disabled",
  );
  const [snapshot, setSnapshot] = React.useState<OrderbookEvent>();

  React.useEffect(() => {
    if (!env.NEXT_PUBLIC_WS_URL || !productId) {
      return;
    }

    const socket: Socket = io(env.NEXT_PUBLIC_WS_URL, {
      transports: ["websocket"],
      reconnectionAttempts: 5,
      auth: { token: getAuthToken() },
    });

    socket.on("connect", () => {
      setStatus("connected");
      socket.emit("orderbook:subscribe", { productId });
    });

    socket.on("disconnect", () => setStatus("disconnected"));
    socket.on("connect_error", () => setStatus("error"));
    socket.on("orderbook:update", (payload: unknown) => {
      const parsed = orderbookEventSchema.safeParse(payload);
      if (parsed.success) {
        setSnapshot(parsed.data);
      }
    });

    return () => {
      socket.emit("orderbook:unsubscribe", { productId });
      socket.disconnect();
    };
  }, [productId]);

  const effectiveStatus: SocketStatus = !env.NEXT_PUBLIC_WS_URL
    ? "disabled"
    : productId
      ? status
      : "disconnected";

  return { status: effectiveStatus, snapshot };
}
