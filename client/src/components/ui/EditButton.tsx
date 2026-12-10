import React from "react";
import { Pencil } from "lucide-react-native";
import PopupButton from "./PopupButton";

export default function EditButton({
  children,
}: {
  children: React.ReactNode;
}) {
  return <PopupButton icon={Pencil}>{children}</PopupButton>;
}
