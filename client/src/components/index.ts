// UI primitives
export { default as Chips, Chip } from "./ui/Chips";
export type { ChipData } from "./ui/Chips";
export { default as ErrorState } from "./ui/ErrorState";
export { default as EditButton } from "./ui/EditButton";
export { default as Group } from "./ui/Group";
export { default as Header } from "./ui/Header";
export { default as Input } from "./ui/Input";
export { default as ModalHeader } from "./ui/ModalHeader";
export { default as MoreButton } from "./ui/MoreButton";
export { default as MultiSelect } from "./ui/MultiSelect";
export { default as Popup } from "./ui/Popup";
export { closePopups, default as PopupButton, usePopup } from "./ui/PopupButton";
export { default as SegmentedProgress } from "./ui/SegmentedProgress";
export { default as Switch } from "./ui/Switch";
export { default as Text } from "./ui/Text";
export { Toaster, toast } from "./ui/Toast";

// Selectors
export { default as AccentColorSelector } from "./selectors/AccentColorSelector";
export { default as AreaPicker } from "./selectors/AreaPicker";
export { default as ColorPicker } from "./selectors/ColorPicker";
export { default as DateTimePicker } from "./selectors/DateTimePicker";
export { default as IconPicker } from "./selectors/IconPicker";
export { default as ProjectSelector } from "./selectors/ProjectSelector";
export { default as ReminderSelector } from "./selectors/ReminderSelector";
export { default as RepeatSelector } from "./selectors/RepeatSelector";
export { default as TagSelector } from "./selectors/TagSelector";
export { default as ThemeSelector } from "./selectors/ThemeSelector";
export { default as TimePicker, TimePickerPopup } from "./selectors/TimePicker";
export { default as TimeWheel } from "./selectors/TimeWheel";

// Layout
export { default as AddButton } from "./layout/AddButton";
export { default as BackButton } from "./layout/BackButton";
export { default as ModalIndicator } from "./layout/ModalIndicator";

// Icons
export {
  ProjectsIcon,
  AreasIcon,
  TagsIcon,
  HabitsIcon,
  NotesIcon,
  GoalsIcon,
} from "./icons/ProfileIcons";

// Illustrations
export { default as LoginCanvas } from "./illustrations/LoginCanvas";
export { default as VerifyEmailCanvas } from "./illustrations/VerifyEmailCanvas";

// Feature components
export { default as SocialAuth } from "./auth/SocialAuth";
export { default as ProfilePictureGenerator } from "./profile/ProfilePictureGenerator";
export { default as ProjectCard } from "./projects/ProjectCard";
export { default as TaskRow } from "./tasks/TaskRow";
export { default as TaskFilterModal } from "./tasks/TaskFilterModal";
