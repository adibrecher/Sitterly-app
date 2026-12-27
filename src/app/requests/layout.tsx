import { ParentScreens } from "../parent-screens";

export default function Layout({ children }: LayoutProps<"/requests">) {
  return <ParentScreens current="/requests">{children}</ParentScreens>;
}
