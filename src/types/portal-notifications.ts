export type PortalNotificationTone = "info" | "warning" | "danger";

export type PortalNotificationItem = {
  id: string;
  title: string;
  description: string;
  href: string;
  count: number;
  tone: PortalNotificationTone;
};

export type PortalNotificationsResponse = {
  items: PortalNotificationItem[];
  total: number;
};
