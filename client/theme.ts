// theme.ts
import { vars } from "nativewind";
// @ts-ignore - Ignore TS error for importing JS file without types
import { cssVariables } from "./src/data/colors";

export const lightTheme = vars(cssVariables.light);
export const darkTheme = vars(cssVariables.dark);
