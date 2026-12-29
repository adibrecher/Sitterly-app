import { ParentScreens } from "../parent-screens";

export default function Layout({ children }: LayoutProps<"/search">) {
  return <ParentScreens current="/search">{children}</ParentScreens>;
}
