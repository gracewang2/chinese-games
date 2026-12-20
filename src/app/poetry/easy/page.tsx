import { LevelPage, levelMetadata } from "@/components/poetry/level-page";

export const metadata = levelMetadata("easy");

export default function EasyPage() {
  return <LevelPage level="easy" />;
}
