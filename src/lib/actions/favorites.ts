"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "../auth/server";
import { toggleFavorite } from "../data/favorites";

export async function toggleFavoriteAction(photoId: string, albumId: string) {
  const user = await requireUser();
  await toggleFavorite(user.sub, photoId);
  revalidatePath(`/client/gallery/${albumId}`);
}
