-- Suchtext eines Drills mit deutschen Wortstämmen ("Würfe" findet "Wurf"), nach Wichtigkeit gewichtet:
-- A Titel, B Ziel, C Beschreibung, D Ablauf, Key Points und Vorgaben.
-- Eigene Funktion, weil array_to_string nicht als IMMUTABLE gilt und damit in einer
-- generierten Spalte verboten ist. Für text[] hängt das Ergebnis nur von der Eingabe ab.
CREATE FUNCTION "drill_search_vector"(title text, objective text, description text, details text[])
RETURNS tsvector
LANGUAGE sql IMMUTABLE PARALLEL SAFE
AS $$
  SELECT setweight(to_tsvector('pg_catalog.german', coalesce(title, '')), 'A')
      || setweight(to_tsvector('pg_catalog.german', coalesce(objective, '')), 'B')
      || setweight(to_tsvector('pg_catalog.german', coalesce(description, '')), 'C')
      || setweight(to_tsvector('pg_catalog.german', coalesce(array_to_string(details, ' '), '')), 'D')
$$;

-- AlterTable: Postgres hält die Spalte selbst aktuell, auch für bestehende Drills
ALTER TABLE "Drill" ADD COLUMN "searchVector" tsvector
GENERATED ALWAYS AS (
  "drill_search_vector"("title", "objective", "description", "execution" || "keyPoints" || "constraints")
) STORED;

-- CreateIndex
CREATE INDEX "Drill_searchVector_idx" ON "Drill" USING GIN ("searchVector");
