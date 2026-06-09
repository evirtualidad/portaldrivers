export type NavigationIcon =
  | "building"
  | "clipboard"
  | "dashboard"
  | "file"
  | "history"
  | "map"
  | "shield"
  | "users";

export type NavigationItem = {
  label: string;
  href: string;
  icon: NavigationIcon;
  group?: "primary" | "configuration";
  attention?: boolean;
  attentionLabel?: string;
};
