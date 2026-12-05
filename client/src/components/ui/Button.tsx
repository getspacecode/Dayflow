import { Pressable, PressableProps } from "react-native";

// 1. Extend PressableProps here
interface Props extends PressableProps {
  variant?: "primary" | "secondary" | "delete";
  className?: string;
  children: React.ReactNode;
}

export default function Button({
  variant = "primary",
  className = "",
  children,
  ...props
}: Props) {
  const classNames = {
    primary: "rounded-md bg-accent self-start p-2 px-8",
    secondary: "rounded-md bg-surface border border-border self-start p-2 px-8",
    delete:
      "rounded-md bg-danger/15 border border-danger/30 self-start p-2 px-8",
  };

  // 2. Handle the variant logic cleanly
  const variantClass =
    variant === "primary"
      ? classNames.primary
      : variant === "secondary"
        ? classNames.secondary
        : classNames.delete;

  return (
    <Pressable {...props} className={`${variantClass} ${className}`}>
      {children}
    </Pressable>
  );
}
