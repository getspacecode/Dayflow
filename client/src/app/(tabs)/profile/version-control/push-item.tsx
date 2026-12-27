import { useLocalSearchParams } from "expo-router";
import { PushConfirm } from "@/components/vcs/PushConfirm";

export default function VersionControlPushItem() {
  const params = useLocalSearchParams<{ id?: string }>();
  const entityId = typeof params.id === "string" ? params.id : undefined;
  return <PushConfirm title="Push item" entityId={entityId} />;
}
