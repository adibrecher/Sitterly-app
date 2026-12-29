import type { ReactNode } from "react";
import { ScreensBar } from "./screens-bar";
import { hasUnseenCancellations } from "./unseen-cancellations";

const screens = { "/received": "בקשות שקיבלתי", "/profile": "הפרופיל והשעות שלי" };

/** The babysitter's screens, with a bar at the bottom that moves between them. */
export async function SitterScreens(props: { current: keyof typeof screens; children: ReactNode; hidden?: boolean }) {
  // The list itself shows what is new, so it needs no dot (AC4.11).
  const dot = !props.hidden && props.current !== "/received" && (await hasUnseenCancellations());
  return (
    <ScreensBar screens={screens} current={props.current} hidden={props.hidden} dot={dot ? "/received" : undefined}>
      {props.children}
    </ScreensBar>
  );
}
