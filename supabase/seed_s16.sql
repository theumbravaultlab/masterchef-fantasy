-- Seeds the CURRENT in-progress season (S16) from the old single-file app's
-- saved state: contestants, team names, point settings, and the completed
-- draft. Episode history is deliberately NOT included — per request, the
-- log starts fresh in the new app.
--
-- Run this ONCE, after schema.sql, in the Supabase SQL Editor.

with new_season as (
  insert into seasons (
    name, subtitle, badge, is_active, team_red_name, team_blue_name,
    points, finalist_bonuses, finalists, draft_complete
  )
  values (
    'Season 16', 'Global Gauntlet', 'S16 • 2026', true, 'Samantha', 'Darren',
    '{"wonChallenge":10,"top3":5,"bottom3":-3,"eliminated":-5,"teamWonMember":6,"teamWonCaptainBonus":4,"teamLost":-2,"teamLostCaptainPenalty":-3}'::jsonb,
    '{"1":25,"2":15,"3":10}'::jsonb,
    '{"1":null,"2":null,"3":null}'::jsonb,
    true
  )
  returning id
),
new_contestants as (
  insert into contestants (season_id, name, region, sort_order)
  select ns.id, c.name, c.region, c.sort_order
  from new_season ns, (values
    ('Julia Cili','Europe',0), ('Nico Savoré','Europe',1), ('Aghata Sunsi','Europe',2),
    ('Basia Newman','Europe',3), ('Ted Pappas','Europe',4),
    ('Aishu Leitz','Asia-Pacific',5), ('Daniel Meng','Asia-Pacific',6), ('Foo Nguyen','Asia-Pacific',7),
    ('Jaime Horan','Asia-Pacific',8), ('Shompa Kabir-Furqan','Asia-Pacific',9),
    ('Rita Igbinoba','Africa',10), ('Dave Patera','Africa',11), ('Heidi Muston','Africa',12),
    ('Peter Egede','Africa',13), ('Nora Chakri','Africa',14),
    ('Tkaiya Dryden','Americas',15), ('Britny Underwood','Americas',16), ('Jake Kelley','Americas',17),
    ('Maria Bourland','Americas',18), ('Camilo Chavez III','Americas',19)
  ) as c(name, region, sort_order)
  returning id, season_id, name
),
picks (pick_order, team, name) as (
  values
    (1,'red','Maria Bourland'), (2,'blue','Aishu Leitz'), (3,'red','Aghata Sunsi'),
    (4,'blue','Rita Igbinoba'), (5,'red','Peter Egede'), (6,'blue','Dave Patera'),
    (7,'red','Heidi Muston'), (8,'blue','Tkaiya Dryden'), (9,'red','Britny Underwood'),
    (10,'blue','Nico Savoré'), (11,'red','Foo Nguyen'), (12,'blue','Daniel Meng'),
    (13,'red','Jaime Horan'), (14,'blue','Julia Cili'), (15,'red','Jake Kelley'),
    (16,'blue','Shompa Kabir-Furqan'), (17,'red','Ted Pappas'), (18,'blue','Basia Newman')
)
insert into draft_picks (season_id, contestant_id, team, pick_order)
select nc.season_id, nc.id, p.team, p.pick_order
from picks p
join new_contestants nc on nc.name = p.name;
