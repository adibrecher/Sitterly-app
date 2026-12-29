import type { ReactNode } from "react";
import { ScreensBar } from "./screens-bar";

const screens = { "/search": "חיפוש", "/requests": "הבקשות שלי" };

/** The parent's screens, with a bar at the bottom that moves between them. */
export function ParentScreens(props: {
  current: keyof typeof screens;
  children: ReactNode;
}) {
  return (
    <ScreensBar screens={screens} current={props.current}>
      {props.children}
    </ScreensBar>
  );
}
