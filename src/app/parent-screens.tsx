import type { ReactNode } from "react";
import { ScreensBar } from "./screens-bar";
import { hasUnseenCancellations } from "./unseen-cancellations";

const screens = { "/search": "חיפוש", "/requests": "הבקשות שלי" };

/** The parent's screens, with a bar at the bottom that moves between them. */
export async function ParentScreens(props: {
  current: keyof typeof screens;
  children: ReactNode;
}) {
  // The list itself shows what is new, so it needs no dot (AC4.11).
  const dot = props.current !== "/requests" && (await hasUnseenCancellations());
  return (
    <ScreensBar screens={screens} current={props.current} dot={dot ? "/requests" : undefined}>
      {props.children}
    </ScreensBar>
  );
}
