import React from "react";
import { Pencil } from "lucide-react-native";
import PopupButton from "./PopupButton";

export default function EditButton({
  children,
  className,
}: {
  children: React.ReactNode;
  className: string;
}) {
  return (
    <PopupButton className={className} icon={Pencil}>
      {children}
    </PopupButton>
  );
}
