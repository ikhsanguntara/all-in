import { getDb } from "./db";

export interface ParamOption {
  id: string;
  code: string;
  label: string;
}

/**
 * Mengambil daftar parameter aktif berdasarkan kode group (untuk dropdown dinamis).
 */
export async function getActiveParamsByGroup(
  groupCode: string
): Promise<ParamOption[]> {
  const db = getDb();
  const group = await db.paramGroup.findUnique({
    where: { code: groupCode },
    select: {
      isActive: true,
      params: {
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { label: "asc" }],
        select: { id: true, code: true, label: true },
      },
    },
  });

  if (!group || !group.isActive) {
    return [];
  }

  return group.params;
}
