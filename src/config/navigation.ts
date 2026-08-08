import {
  Bell,
  BookHeart,
  BookOpen,
  Brain,
  ChartNoAxesColumn,
  CircleUserRound,
  Compass,
  GalleryVerticalEnd,
  Library,
  NotebookPen,
  ScrollText,
  Settings,
  SunMedium,
  UsersRound,
} from "lucide-react";

export const primaryNavigation = [
  { href: "/today", label: "Today", icon: SunMedium },
  { href: "/bible", label: "Bible", icon: BookOpen },
  { href: "/discover", label: "Discover", icon: GalleryVerticalEnd },
  { href: "/community", label: "Community", icon: UsersRound },
  { href: "/plans", label: "Plans", icon: ScrollText },
  { href: "/journal", label: "Journal", icon: NotebookPen },
  { href: "/memory", label: "Memory", icon: Brain },
  { href: "/journey", label: "Journey Figures", icon: Compass },
  { href: "/progress", label: "Progress", icon: ChartNoAxesColumn },
];

export const accountNavigation = [
  { href: "/library", label: "Library", icon: Library },
  { href: "/notifications", label: "Notifications", icon: Bell },
  { href: "/profile", label: "Profile", icon: CircleUserRound },
  { href: "/settings", label: "Settings", icon: Settings },
];

export const mobileNavigation = [
  primaryNavigation[0],
  primaryNavigation[1],
  primaryNavigation[2],
  primaryNavigation[4],
  { href: "/more", label: "More", icon: BookHeart },
];
