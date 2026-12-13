// Components barrel exports

// Common — universal UI primitives (used everywhere)
export { default as Button } from "./common/Button";
export { default as Input } from "./common/Input";
export { default as Text } from "./common/Text";
export { default as SocialAuth } from "./common/SocialAuth";
export { Toaster } from "./common/Toast";
export { toast } from "./common/Toast";

// Forms — selectors and form-related inputs
export { default as Chips } from "./forms/Chips";
export { default as Chip } from "./forms/Chips";
export { default as ListItem } from "./forms/ListItem";
export { default as Segments } from "./forms/Segments";
export { default as SegmentedProgress } from "./forms/SegmentedProgress";
export { default as MultiSelect } from "./forms/MultiSelect";

// Popup system
export { default as Popup } from "./ui/Popup";
export { default as Group } from "./ui/Group";
export { default as PopupButton } from "./ui/PopupButton";
export { default as MoreButton } from "./ui/MoreButton";
export { default as EditButton } from "./ui/EditButton";

// Form selectors (popup-based)
export { default as ModalHeader } from "./ui/ModalHeader";
export { default as ColorPicker } from "./ui/ColorPicker";
export { default as IconPicker } from "./ui/IconPicker";
export { default as AreaPicker } from "./ui/AreaPicker";
export { default as ProjectSelector } from "./ui/ProjectSelector";
export { default as TagSelector } from "./ui/TagSelector";
export { default as ReminderSelector } from "./ui/ReminderSelector";
export { default as RepeatSelector } from "./ui/RepeatSelector";
export { default as ThemeSelector } from "./ui/ThemeSelector";
export { default as AccentColorSelector } from "./ui/AccentColorSelector";
export { default as DateTimePicker } from "./ui/DateTimePicker";
export { default as TimeSelector } from "./ui/TimeSelector";
export { default as TaskDetailRow } from "./ui/TaskDetailRow";

// Layout
export { default as BackButton } from "./layout/BackButton";
export { default as AddButton } from "./layout/AddButton";

// Decoration — visual-only elements
export { default as ModalIndicator } from "./decoration/ModalIndicator";
export {
  TaskIcon,
  EventIcon,
  ReminderIcon,
  HabitIcon,
  NoteIcon,
  GoalIcon,
} from "./decoration/ItemIcons";
export {
  ProjectsIcon,
  AreasIcon,
  TagsIcon,
  HabitsIcon,
  NotesIcon,
  GoalsIcon,
} from "./decoration/ProfileIcons";

// Illustrations / one-time-use canvases
export { default as LoginCanvas } from "./illustrations/LoginCanvas";
export { default as VerifyEmailCanvas } from "./one-time-use/VerifyEmailCanvas";
export { default as ProfilePictureGenerator } from "./one-time-use/ProfilePictureGenerator";
export { default as PrioritySelector } from "./one-time-use/PrioritySelector";

// components
export { default as ProjectComponent } from "./ui/Project";
