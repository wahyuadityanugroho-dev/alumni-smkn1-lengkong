"use client";
import { useEffect } from "react";
import { markNotificationsRead } from "@/actions/notifications";
export function MarkRead() {
  useEffect(() => { markNotificationsRead().catch(() => {}); }, []);
  return null;
}
