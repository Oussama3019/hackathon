-- Fictional handover demo: students who leave Rennes pass their life on to students who arrive.
-- The story: Sarah leaves Rennes for an exchange semester in Montréal two days before Alex arrives
-- from Montréal. Everything she leaves behind is exactly what he needs.

-- ===================================================================== ARRIVALS
INSERT INTO arrivals (profile_id, city, school_id, arriving_on)
VALUES (:profile_alex, 'Rennes', :school_ensai, :days_ahead_44);

-- ===================================================================== SARAH (ENSAI → Montréal)
-- capture: handover_sarah
INSERT INTO handovers (profile_id, city, school_id, leaving_on, heading_to, note, created_at)
VALUES (:profile_sarah, 'Rennes', :school_ensai, :days_ahead_42, 'Université de Montréal (exchange semester)',
  'Start the CAF file the week you sign your lease, not later — it is paid from the month after. Get the KorriGo card at the Villejean metro agency, they do the student rate on the spot. And the ENSAI shuttle is free, nobody tells you.',
  :hours_ago_48) RETURNING id;

INSERT INTO handover_items (handover_id, kind, title, description, price, price_unit, status)
VALUES
  (:handover_sarah, 'room', 'My room in a 3-person flatshare, Villejean',
   '12 m², furnished, 3 minutes from Villejean-Université metro, big shared kitchen. My flatmates Inès and Tom are lovely. I''ll introduce you to the landlord — he''d rather have someone I vouch for than go through an agency.',
   390, 'month', 'AVAILABLE'),
  (:handover_sarah, 'bike', 'City bike + U-lock',
   'Old but reliable, 3 gears, lights work. 12 minutes to ENSAI.', 40, '', 'AVAILABLE'),
  (:handover_sarah, 'furniture', 'Desk, lamp and a comfy chair',
   'They stay in the room if you take it, otherwise come and get them.', NULL, '', 'AVAILABLE'),
  (:handover_sarah, 'kitchen', 'Pots, pans and a rice cooker',
   'Enough for a proper first dinner.', NULL, '', 'AVAILABLE'),
  (:handover_sarah, 'tips', 'My CAF file, step by step',
   'Screenshots of every screen and the exact documents they asked me for. Saved me a month the second time.', NULL, '', 'AVAILABLE'),
  (:handover_sarah, 'contacts', 'A seat at the ENSAI board games club',
   'I run it and need someone to take over the Thursday nights. Best way to make friends in your first week.', NULL, '', 'AVAILABLE');

-- someone else already asked for the bike
INSERT INTO handover_requests (item_id, profile_id, message, status, created_at)
VALUES ((SELECT id FROM handover_items WHERE handover_id = :handover_sarah AND kind = 'bike'), :profile_hugo,
  'Hi Sarah! I could pick it up any evening before you leave.', 'PENDING', :hours_ago_20);

-- ===================================================================== CHLOÉ (ENSAI → internship in Paris)
-- capture: handover_chloe
INSERT INTO handovers (profile_id, city, school_id, leaving_on, heading_to, note, created_at)
VALUES (:profile_chloe, 'Rennes', :school_ensai, :days_ahead_65, 'Internship in Paris',
  'Pick the optional courses for the people, not the title. And apply for internships in October, not in March.',
  :hours_ago_30) RETURNING id;

INSERT INTO handover_items (handover_id, kind, title, description, price, price_unit, status)
VALUES
  (:handover_chloe, 'books', 'Stats & ML textbooks',
   'All of Statistics (Wasserman) and The Elements of Statistical Learning, annotated.', 20, '', 'AVAILABLE'),
  (:handover_chloe, 'furniture', 'IKEA bookshelf', 'You carry it, it''s yours.', NULL, '', 'AVAILABLE'),
  (:handover_chloe, 'contacts', 'An intro to the Ouest Analytics data team',
   'They take an ENSAI intern every summer. I''ll put you in touch.', NULL, '', 'AVAILABLE');

-- ===================================================================== YASMINE (Université de Rennes → Rabat)
-- capture: handover_yasmine
INSERT INTO handovers (profile_id, city, school_id, leaving_on, heading_to, note, created_at)
VALUES (:profile_yasmine, 'Rennes', :school_ur, :days_ahead_24, 'Back to Rabat',
  'Book your préfecture appointment the day the website opens new slots (Monday 9:00). Everything else can wait.',
  :hours_ago_70) RETURNING id;

INSERT INTO handover_items (handover_id, kind, title, description, price, price_unit, status)
VALUES
  (:handover_yasmine, 'room', 'Studio near Sainte-Anne', '18 m² with a kitchenette, available from late December.', 520, 'month', 'AVAILABLE'),
  (:handover_yasmine, 'kitchen', 'Microwave and kettle', 'Both work perfectly.', 15, '', 'AVAILABLE'),
  (:handover_yasmine, 'tips', 'My titre de séjour checklist', 'The full list, in the order the préfecture wants it.', NULL, '', 'AVAILABLE');

INSERT INTO handover_requests (item_id, profile_id, message, status, created_at)
VALUES ((SELECT id FROM handover_items WHERE handover_id = :handover_yasmine AND kind = 'kitchen'), :profile_mateo,
  'Can I pick them up on Saturday?', 'PENDING', :hours_ago_6);
