-- Beispieldaten der Testumgebung. Die ersten User können sich anmelden, siehe stub/users.ts.
INSERT INTO "User"("id","clerkId","email","name","role","team","status","updatedAt","createdAt","lastLoginAt") VALUES
('u1','admin','admin@example.com','Alex Admin','ADMIN',NULL,'ACTIVE',now(),now()-interval '60 days',now()),
('u2','coach','coach@example.com','Kim Coach','COACH','U14','ACTIVE',now(),now()-interval '2 days',now()-interval '3 days'),
('u3','headcoach','headcoach@example.com','Heike Head','HEADCOACH','NBBL','ACTIVE',now(),now()-interval '50 days',now()-interval '1 day'),
('u4','jugend','jugend@example.com','Juri Jugend','JUGENDCOACH','U10','ACTIVE',now(),now()-interval '40 days',NULL),
('u5','gesperrt','gesperrt@example.com','Gero Gesperrt','COACH',NULL,'BANNED',now(),now()-interval '90 days',now()-interval '45 days');
-- Mehr als eine Seite in /admin/users
INSERT INTO "User"("id","clerkId","email","name","role","updatedAt")
SELECT 'm'||i,'m'||i,'muster_'||i||'@example.com','Muster '||lpad(i::text,2,'0'),'JUGENDCOACH',now() FROM generate_series(1,27) i;

-- 64 Drills, die Hälfte freigegeben. d3 hat einen langen Titel, d9 liegt im Papierkorb.
INSERT INTO "Drill"("id","title","category","level","status","duration","players","objective","description","videoUrl","execution","keyPoints","subcategories","authorId","adminComment","updatedAt","createdAt","deletedAt")
SELECT 'd'||i,
 'Testdrill '||i||CASE WHEN i=3 THEN ' mit einem wirklich sehr langen Titel, der auf dem Handy nicht in eine Zeile passt' ELSE '' END,
 (enum_range(NULL::"Category"))[1+i%7],
 (enum_range(NULL::"Level"))[1+i%6],
 s,
 5+5*(i%6),
 (ARRAY['2+','ca 10-16','5'])[1+i%3],
 (ARRAY['Sprungwurf aus dem Dribbling','Abschluss unter Kontakt','Helpside rechtzeitig besetzen'])[1+i%3],
 CASE WHEN i%2=0 THEN 'Ausführliche Beschreibung zu Testdrill '||i||'.' END,
 'https://example.com/v'||i||'.mp4',
 ARRAY['Zwei Reihen an der Baseline','Auf Signal starten'],
 ARRAY['Augen zum Korb','Tiefer Schwerpunkt'],
 CASE WHEN i%4=0 THEN ARRAY['1v1'] ELSE '{}' END,
 CASE WHEN i%3=0 THEN 'u3' ELSE 'u2' END,
 CASE WHEN s IN ('REJECTED','REVISION_REQUESTED') THEN 'Bitte Coaching Points ergänzen' END,
 now(), now()-i*interval '7 hours', CASE WHEN i=9 THEN now() END
FROM (SELECT i, (ARRAY['APPROVED','APPROVED','PENDING','APPROVED','REJECTED','APPROVED','IN_REVIEW','REVISION_REQUESTED'])[1+i%8]::"DrillStatus" AS s
      FROM generate_series(1,64) i) x;
INSERT INTO "DrillReview"("id","drillId","authorId","status","comment","createdAt")
SELECT 'r'||"id","id",'u1',"status","adminComment",now()-interval '1 hour' FROM "Drill" WHERE "status" NOT IN ('PENDING','DRAFT');
INSERT INTO "Mistake"("id","drillId","order","error","fix") VALUES
('f1','d1',0,'Ball zu hoch','Dribbling unter Kniehöhe'),('f2','d1',1,'Blick am Boden',NULL);
INSERT INTO "Tag"("id","name") VALUES ('t1','Aufwärmen'),('t2','Transition');
INSERT INTO "DrillTag"("drillId","tagId") VALUES ('d1','t1'),('d3','t1'),('d3','t2');

INSERT INTO "DrillView"("id","drillId","userId","createdAt")
SELECT 'v'||i,'d'||(1+(i*i)%64),'u2',now()-(i*i%89)*interval '1 day'-interval '1 minute' FROM generate_series(1,300) i;
-- Grenzfall: 23:30 UTC ist in Dresden schon der nächste Tag
INSERT INTO "DrillView"("id","drillId","userId","createdAt") VALUES ('edge','d1','u2',current_date-3+time '23:30');
INSERT INTO "Favorite"("userId","drillId") VALUES ('u1','d1'),('u2','d1'),('u2','d3');
INSERT INTO "FilterPreset"("id","name","query") VALUES ('p1','Wurftraining U14','category=SHOOTING&level=U13_U14');

INSERT INTO "Playlist"("id","title","visibility","authorId","updatedAt") VALUES
('pl1','Nur für mich','PRIVATE','u2',now()),('pl2','Team U14','TEAM','u2',now()),('pl3','Für alle','PUBLIC','u3',now());
INSERT INTO "PlaylistDrill"("playlistId","drillId","order")
SELECT p,d,row_number() OVER (PARTITION BY p)-1 FROM unnest(ARRAY['pl1','pl2','pl3']) p, unnest(ARRAY['d1','d3','d5']) d;
INSERT INTO "PracticePlan"("id","title","team","date","authorId","updatedAt") VALUES
('tp1','Training U14','U14',current_date+1,'u2',now()),('tp2','Vorlage ohne Datum',NULL,NULL,'u2',now());
INSERT INTO "PracticePlanItem"("id","planId","drillId","customTitle","duration","order") VALUES
('ti1','tp1',NULL,'Aufwärmen',10,0),('ti2','tp1','d1','Testdrill 1',20,1),('ti3','tp2','d3','Testdrill 3',15,0);

-- Resources und Fortbildungen: je Art ein bis zwei, Kims Fortbildung c1 ist schon gesehen
INSERT INTO "Resource"("id","kind","category","title","description","source","duration","url","updatedAt","createdAt") VALUES
('r_tool1','TOOL','CLUB','Trainingsplan-Vorlage','Vorlage für 90 Minuten.',NULL,NULL,'https://example.com/plan',now(),now()-interval '1 day'),
('r_tool2','TOOL','CLUB','Spielregeln Jugend',NULL,'DBB',NULL,'https://example.com/regeln.pdf',now(),now()-interval '2 days'),
('r_vid1','VIDEO','TACTICS','Transition Offense erklärt','Kurzes Lehrvideo.','Beispielkanal',12,'https://www.youtube.com/watch?v=dQw4w9WgXcQ',now(),now()-interval '3 days'),
('r_pap1','PAPER','LEARNING','Constraints-Led Approach im Nachwuchs',NULL,'Beispiel-Journal 2025',NULL,'https://example.com/studie',now(),now()-interval '4 days'),
('r_book1','BOOK','LEARNING','Wie wir Bewegung lernen','Einführung ohne Link.','Beispiel Autor',NULL,NULL,now(),now()-interval '5 days'),
('c1','CLINIC','TACTICS','Fortbildung Pick and Roll','Gesehen von Kim.','Beispiel Referent',45,'https://vimeo.com/12345678',now(),now()-interval '6 days'),
('c2','CLINIC','ATHLETICS','Fortbildung Belastungssteuerung',NULL,'Beispiel Referent',90,'https://example.com/fortbildung',now(),now()-interval '7 days');
INSERT INTO "ResourceSeen"("userId","resourceId") VALUES ('u2','c1');
