// The one alert of messages that fit no field. It is a live region next to the submit button; when no field
// can take the focus it takes it, so the keyboard and screen reader user lands on the reason.
import { useEffect, useRef } from "react";
import { c } from "../ui/kit.ts";

export function FormAlert({ messages, focus }: { messages: string[]; focus: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { if (messages.length && focus) ref.current?.focus(); }, [messages, focus]);
  if (!messages.length) return null;
  return (
    <div ref={ref} role="alert" tabIndex={-1} data-form-alert style={{ position: "absolute", left: 16, right: 16, bottom: 56, fontSize: 12, color: c("error"), outline: "none" }}>
      {messages.join(" ")}
    </div>
  );
}
