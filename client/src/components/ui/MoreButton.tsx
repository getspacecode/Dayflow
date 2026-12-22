import React from "react";
import { Ellipsis } from "lucide-react-native";
import PopupButton from "@/components/ui/PopupButton";

export default function MoreButton({
  children,
}: {
  children: React.ReactNode;
}) {
  return <PopupButton icon={Ellipsis}>{children}</PopupButton>;
}
