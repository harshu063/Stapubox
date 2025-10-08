import { Stack } from "expo-router";

export default function Layout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      {/* Hide header for every screen, including (tabs)/index */}
    </Stack>
  );
}
