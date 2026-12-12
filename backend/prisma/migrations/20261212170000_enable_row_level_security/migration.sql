-- Hosted Postgres platforms such as Supabase serve the public schema over an auto-generated
-- REST API. Row-level security with no policies denies that path completely. The application
-- connects as the tables' owner, to which RLS does not apply, so it is unaffected.
ALTER TABLE "users" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "events" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "bookings" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "_prisma_migrations" ENABLE ROW LEVEL SECURITY;
