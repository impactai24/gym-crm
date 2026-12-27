import { currentGym } from "@/lib/auth";
import { gymStore, readPhoto } from "@/lib/store";
import type { Member } from "@/lib/types";

// Member photos are private: only someone signed in to the member's own gym can see them.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const gym = await currentGym();
  if (!gym) return new Response("Sign in first", { status: 401 });
  const { id } = await params;
  // Only this one member is read: a page can ask for many photos at once.
  const member = await gymStore(gym.id).one<Member>("gym_members", id);
  if (!member?.photo_path) return new Response("No photo", { status: 404 });
  const bytes = await readPhoto(member.photo_path);
  if (!bytes) return new Response("No photo", { status: 404 });
  const type = member.photo_path.endsWith(".png") ? "image/png" : member.photo_path.endsWith(".webp") ? "image/webp" : "image/jpeg";
  // The URL carries ?v=<file name>, so a new photo gets a new URL and the old one can be cached.
  return new Response(new Uint8Array(bytes), { headers: { "Content-Type": type, "X-Content-Type-Options": "nosniff", "Cache-Control": "private, max-age=31536000, immutable" } });
}
