import { LevelPage, levelMetadata } from "@/components/poetry/level-page";

export const metadata = levelMetadata("hard");

export default function HardPage() {
  return <LevelPage level="hard" />;
}
