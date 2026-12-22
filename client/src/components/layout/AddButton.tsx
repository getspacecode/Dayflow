import { Pressable } from "react-native";
import { Plus } from "lucide-react-native";
import { router, usePathname } from "expo-router";

const modalRoutes: Record<string, string> = {
  "/tasks": "/(modals)/add-task",
  "/events": "/(modals)/add-event",
  "/calendar": "/(modals)/add-event",
};

export default function AddButton({ onPress }: { onPress?: () => void } = {}) {
  const pathname = usePathname();
  const modalRoute = modalRoutes[pathname];

  if (!onPress && !modalRoute) return null;

  return (
    <Pressable
      onPress={onPress ?? (() => router.push(modalRoute as any))}
      className="z-50 absolute right-4 bottom-4 w-15 h-15 rounded-pill bg-accent items-center justify-center active:opacity-80"
      style={{
        shadowColor: "#6366F1",
        shadowOpacity: 0.3,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 4 },
        elevation: 6,
      }}
    >
      <Plus size={28} color="#FFFFFF" strokeWidth={2.5} />
    </Pressable>
  );
}
