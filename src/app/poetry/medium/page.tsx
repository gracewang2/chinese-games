import { LevelPage, levelMetadata } from "@/components/poetry/level-page";

export const metadata = levelMetadata("medium");

export default function MediumPage() {
  return <LevelPage level="medium" />;
}
