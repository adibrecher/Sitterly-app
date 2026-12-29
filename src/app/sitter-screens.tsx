import type { ReactNode } from "react";
import { ScreensBar } from "./screens-bar";

const screens = { "/received": "בקשות שקיבלתי", "/profile": "הפרופיל והשעות שלי" };

/** The babysitter's screens, with a bar at the bottom that moves between them. */
export function SitterScreens(props: { current: keyof typeof screens; children: ReactNode; hidden?: boolean }) {
  return (
    <ScreensBar screens={screens} current={props.current} hidden={props.hidden}>
      {props.children}
    </ScreensBar>
  );
}
