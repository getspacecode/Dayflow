import { Pressable } from "react-native";
import { Plus } from "lucide-react-native";
import { router, usePathname } from "expo-router";

const modalRoutes: Record<string, string> = {
  "/tasks": "/(modals)/add-task",
  "/events": "/(modals)/add-event",
  "/calendar": "/(modals)/add-event",
};

export default function AddButton() {
  const pathname = usePathname();

  const modalRoute = modalRoutes[pathname];

  if (!modalRoute) return null;

  return (
    <Pressable
      onPress={() => router.push(modalRoute as any)}
      className="z-50 absolute right-6 bottom-0 rounded-full bg-accent p-4 active:opacity-70"
    >
      <Plus size={24} color="#fff" strokeWidth={2.5} />
    </Pressable>
  );
}
