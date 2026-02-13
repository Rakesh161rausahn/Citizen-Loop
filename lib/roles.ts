import type { Profile } from "@/lib/types";

export function isAdmin(user: Pick<Profile, "role"> | null | undefined): boolean {
  return user?.role === "admin";
}
