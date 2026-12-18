import { requireAuthenticatedUser } from "@/lib/supabase/server";
import { NotesManager } from "@/components/notes/notes-manager";
import type { LearningNote, LearningPhase } from "@/types/database";

export const dynamic = "force-dynamic";

const ALLOWED_PAGE_SIZES = [10, 15, 25, 50, 100];

export default async function LearningNotesPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    category?: string;
    page?: string;
    pageSize?: string;
  }>;
}) {
  const params = await searchParams;
  const requestedSize = Number(params.pageSize);
  const pageSize = ALLOWED_PAGE_SIZES.includes(requestedSize) ? requestedSize : 10;
  const page = Math.max(1, Number(params.page) || 1);
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const { supabase, user } = await requireAuthenticatedUser();

  let notesQuery = supabase
    .from("learning_notes")
    .select("*, phase:learning_phases(id, title)", { count: "exact" })
    .eq("user_id", user.id)
    .order("is_pinned", { ascending: false })
    .order("updated_at", { ascending: false })
    .range(from, to);

  if (params.category && params.category !== "all") {
    notesQuery = notesQuery.eq("category", params.category);
  }
  if (params.q && params.q.trim()) {
    const term = params.q.trim().replace(/,/g, "");
    notesQuery = notesQuery.or(`title.ilike.%${term}%,content.ilike.%${term}%`);
  }

  const [notesRes, phasesRes] = await Promise.all([
    notesQuery,
    supabase
      .from("learning_phases")
      .select("*")
      .eq("user_id", user.id)
      .order("phase_number", { ascending: true }),
  ]);

  const totalCount = notesRes.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  return (
    <NotesManager
      notes={(notesRes.data ?? []) as LearningNote[]}
      phases={(phasesRes.data ?? []) as LearningPhase[]}
      page={page}
      pageSize={pageSize}
      totalCount={totalCount}
      totalPages={totalPages}
    />
  );
}
