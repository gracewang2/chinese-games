/** Test mode gives unlimited fresh sets. On in development; off on the live site unless enabled. */
export const TEST_MODE =
  process.env.NODE_ENV !== "production" ||
  process.env.NEXT_PUBLIC_TEST_MODE === "1";
