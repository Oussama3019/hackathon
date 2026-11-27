-- Fictional Quest System demo: the quest board, the "Your first month in Rennes" chain,
-- a knowledge card, the reward history it produced and the demo rewards shop.
-- Every quest, partner and coupon here is FICTIONAL.
-- Rewards follow services/rewards.py: source_key = "<reward>:<quest or card or contribution id>".

-- ===================================================================== FIND & EXCHANGE
-- capture: quest_room
INSERT INTO quests (creator_id, category, mode, kind, title, description, city, area, online, visibility, status, start_at, deadline, max_participants, price, details, sponsor, created_at, completed_at)
VALUES (:profile_ines, 'find_exchange', 'offer', 'housing',
  'Room in a 3-person flatshare, Villejean, from January',
  'My flatmate leaves for an exchange in January. 12 m² furnished room, metro line a at 3 minutes, big shared kitchen, two calm flatmates (psychology and history students). Video visit possible if you are still abroad.',
  'Rennes', 'Villejean, near the metro', FALSE, 'public', 'OPEN', NULL, :days_ahead_30, NULL, 390,
  '{"move_in": "2027-01-04"}', NULL, :hours_ago_20, NULL) RETURNING id;

-- capture: quest_furniture
INSERT INTO quests (creator_id, category, mode, kind, title, description, city, area, online, visibility, status, start_at, deadline, max_participants, price, details, sponsor, created_at, completed_at)
VALUES (:profile_kwame, 'find_exchange', 'offer', 'furniture',
  'Free: desk, lamp and chair before I move out',
  'Moving to Paris for my internship. A desk (120 cm), a desk lamp and an office chair, all in good condition. Free for a student who needs them, you just have to pick them up.',
  'Rennes', 'Villejean', FALSE, 'public', 'OPEN', NULL, :days_ahead_20, NULL, 0,
  '{"condition": "good"}', NULL, :hours_ago_30, NULL) RETURNING id;

-- capture: quest_bike
INSERT INTO quests (creator_id, category, mode, kind, title, description, city, area, online, visibility, status, start_at, deadline, max_participants, price, details, sponsor, created_at, completed_at)
VALUES (:profile_chloe, 'find_exchange', 'offer', 'bike',
  'City bike with lights and lock, 60 €',
  'Upgraded to an electric bike, selling my old city bike. 3 gears, front and back lights, a good U-lock included. Perfect to ride to campus.',
  'Rennes', 'Sainte-Anne', FALSE, 'public', 'OPEN', NULL, NULL, NULL, 60,
  '{"condition": "good"}', NULL, :hours_ago_70, NULL) RETURNING id;

-- capture: quest_books
INSERT INTO quests (creator_id, category, mode, kind, title, description, city, area, online, visibility, status, start_at, deadline, max_participants, price, details, sponsor, created_at, completed_at)
VALUES (:profile_mateo, 'find_exchange', 'request', 'books',
  'Looking for a second-hand probability textbook',
  'Any classic probability or statistics textbook in English or French. I can pick it up anywhere on the Beaulieu campus.',
  'Rennes', 'Beaulieu campus', FALSE, 'public', 'JOINED', NULL, :days_ahead_14, NULL, 15,
  '{}', NULL, :hours_ago_50, NULL) RETURNING id;

-- capture: quest_flathunt
INSERT INTO quests (creator_id, category, mode, kind, title, description, city, area, online, visibility, status, start_at, deadline, max_participants, price, details, sponsor, created_at, completed_at)
VALUES (:profile_sarah, 'find_exchange', 'offer', 'housing',
  'Flat-hunting buddy: I visit rooms for newcomers who are still abroad',
  'I found my flat from Brest without visiting first, so I know the stress. If you are not in Rennes yet, I can visit a room for you (video call), check the street and the metro, and tell you honestly what I think.',
  'Rennes', 'Anywhere on metro lines a and b', FALSE, 'public', 'COMPLETED', NULL, NULL, NULL, 0,
  '{}', NULL, :hours_ago_1000, :hours_ago_900) RETURNING id;

-- ===================================================================== HELP & LEARN
-- capture: quest_clinic
INSERT INTO quests (creator_id, category, mode, kind, title, description, city, area, online, visibility, status, start_at, deadline, max_participants, price, details, sponsor, created_at, completed_at)
VALUES (:profile_yasmine, 'help_learn', 'offer', 'paperwork',
  'CAF and visa paperwork clinic in a café',
  'Bring your laptop and your documents: we fill in the CAF application and the visa validation together, step by step. I have done both twice.',
  'Rennes', 'City centre', FALSE, 'public', 'COMPLETED', NULL, NULL, 6, NULL,
  '{"skills": ["CAF", "VLS-TS validation"]}', NULL, :hours_ago_950, :hours_ago_860) RETURNING id;

-- capture: quest_cv
INSERT INTO quests (creator_id, category, mode, kind, title, description, city, area, online, visibility, status, start_at, deadline, max_participants, price, details, sponsor, created_at, completed_at)
VALUES (:profile_mateo, 'help_learn', 'request', 'cv',
  'Can someone review my CV for a data internship?',
  'One page, in English and French. I would love feedback from someone who already did an internship in a Rennes company.',
  'Rennes', '', TRUE, 'public', 'JOINED', NULL, :days_ahead_10, 1, NULL,
  '{"skills": ["CV", "Data internships"], "exchange": "I can help with Spanish in return"}', NULL, :hours_ago_40, NULL) RETURNING id;

-- capture: quest_python
INSERT INTO quests (creator_id, category, mode, kind, title, description, city, area, online, visibility, status, start_at, deadline, max_participants, price, details, sponsor, created_at, completed_at)
VALUES (:profile_hugo, 'help_learn', 'offer', 'tutoring',
  'Free Python tutoring for beginners',
  'One hour a week on Discord or at the Beaulieu library: variables to pandas. Ideal before a data science programme.',
  'Rennes', 'Beaulieu library or online', TRUE, 'public', 'OPEN', NULL, NULL, 4, NULL,
  '{"skills": ["Python", "pandas"]}', NULL, :hours_ago_60, NULL) RETURNING id;

-- capture: quest_moving
INSERT INTO quests (creator_id, category, mode, kind, title, description, city, area, online, visibility, status, start_at, deadline, max_participants, price, details, sponsor, created_at, completed_at)
VALUES (:profile_ines, 'help_learn', 'request', 'moving',
  'Help me move boxes to my new flat on Saturday',
  'Two hours of carrying boxes from Villejean to Sainte-Anne (metro). Pizza and eternal gratitude guaranteed.',
  'Rennes', 'Villejean → Sainte-Anne', FALSE, 'public', 'JOINED', NULL, :days_ahead_3, 3, NULL,
  '{"exchange": "Pizza for everyone"}', NULL, :hours_ago_26, NULL) RETURNING id;

-- ===================================================================== SOCIAL & HANGOUTS
-- capture: quest_welcome
INSERT INTO quests (creator_id, category, mode, kind, title, description, city, area, online, visibility, status, start_at, deadline, max_participants, price, details, sponsor, created_at, completed_at)
VALUES (:profile_lina, 'social', 'event', 'coffee',
  'Welcome coffee for newcomers',
  'New in Rennes or arriving soon? Come and meet other students over a coffee: no agenda, just faces and good tips. Speak French, English, Spanish or a mix.',
  'Rennes', 'Place Sainte-Anne', FALSE, 'public', 'JOINED', :at_day_2_h10, NULL, 8, NULL,
  '{"level": "Everyone welcome"}', NULL, :hours_ago_48, NULL) RETURNING id;

-- capture: quest_rally
INSERT INTO quests (creator_id, category, mode, kind, title, description, city, area, online, visibility, status, start_at, deadline, max_participants, price, details, sponsor, created_at, completed_at)
VALUES (:profile_sarah, 'social', 'event', 'explore',
  'Campus and associations rally at ENSAI',
  'A one-hour treasure hunt across the Ker Lann campus to meet the student associations (board games, sport, music, data club). Ends with crêpes.',
  'Rennes', 'ENSAI, Ker Lann campus (Bruz)', FALSE, 'public', 'JOINED', :at_day_8_h14, NULL, 15, NULL,
  '{}', NULL, :hours_ago_24, NULL) RETURNING id;

-- capture: quest_badminton
INSERT INTO quests (creator_id, category, mode, kind, title, description, city, area, online, visibility, status, start_at, deadline, max_participants, price, details, sponsor, created_at, completed_at)
VALUES (:profile_mateo, 'social', 'event', 'sport',
  'Badminton for beginners',
  'Friendly games, no level needed. The hall lends rackets and shuttles to students for this session.',
  'Rennes', 'Breizh Sports Hall, Beaulieu', FALSE, 'public', 'JOINED', :at_day_4_h18, NULL, 8, NULL,
  '{"level": "Beginners welcome, rackets provided"}', 'Breizh Sports Hall (demo partner)', :hours_ago_36, NULL) RETURNING id;

-- capture: quest_boardgames
INSERT INTO quests (creator_id, category, mode, kind, title, description, city, area, online, visibility, status, start_at, deadline, max_participants, price, details, sponsor, created_at, completed_at)
VALUES (:profile_sarah, 'social', 'event', 'games',
  'Board-game evening at ENSAI',
  'Wednesday night games: Codenames, Dixit, Catan. Bring snacks if you like.',
  'Rennes', 'ENSAI, room 104', FALSE, 'public', 'COMPLETED', :at_day_ago_4_h19, NULL, 12, NULL,
  '{}', NULL, :hours_ago_300, :hours_ago_98) RETURNING id;

-- capture: quest_predeparture
INSERT INTO quests (creator_id, category, mode, kind, title, description, city, area, online, visibility, status, start_at, deadline, max_participants, price, details, sponsor, created_at, completed_at)
VALUES (:profile_lina, 'social', 'event', 'study',
  'Online pre-departure meetup for international students',
  'A video call for students arriving in Rennes this winter: visa, housing, what to pack, and many questions answered by students who arrived last year.',
  'Rennes', '', TRUE, 'public', 'COMPLETED', :at_day_ago_6_h18, NULL, 30, NULL,
  '{}', NULL, :hours_ago_400, :hours_ago_148) RETURNING id;

-- ===================================================================== COLLECTIVE CHALLENGE
-- capture: quest_guide
INSERT INTO quests (creator_id, category, mode, kind, title, description, city, area, online, visibility, status, start_at, deadline, max_participants, price, details, sponsor, created_at, completed_at)
VALUES (:profile_ines, 'challenge', 'challenge', 'guide',
  'Build the ultimate student guide to Rennes',
  'Everyone writes one chapter about what they know best. The result becomes a city guide on GlobalStudent for the next newcomers.',
  'Rennes', '', FALSE, 'public', 'JOINED', NULL, :days_ahead_21, 12, NULL,
  '{"objective": "A complete, student-written guide to living in Rennes", "expected_contributions": ["Study spots", "Cheap eats", "Sports clubs", "Libraries", "Night buses", "Housing tips"], "completion_criteria": "Every chapter written and checked by a second student"}',
  NULL, :hours_ago_200, NULL) RETURNING id;

-- ===================================================================== participants
INSERT INTO quest_participants (quest_id, profile_id, status, message, joined_at) VALUES
  (:quest_books, :profile_hugo, 'JOINED', 'I have an old Ross probability book, it''s yours for 10 €!', :hours_ago_45),
  (:quest_flathunt, :profile_mateo, 'JOINED', 'I''m still in Madrid, could you check a room in Villejean for me?', :hours_ago_990),
  (:quest_clinic, :profile_kwame, 'JOINED', '', :hours_ago_940),
  (:quest_clinic, :profile_mateo, 'JOINED', '', :hours_ago_930),
  (:quest_cv, :profile_chloe, 'JOINED', 'Send it over, I review CVs for fun!', :hours_ago_30),
  (:quest_moving, :profile_mateo, 'JOINED', 'Count me in.', :hours_ago_20),
  (:quest_welcome, :profile_mateo, 'JOINED', '', :hours_ago_47),
  (:quest_welcome, :profile_ines, 'JOINED', '', :hours_ago_40),
  (:quest_welcome, :profile_kwame, 'JOINED', '', :hours_ago_33),
  (:quest_rally, :profile_chloe, 'JOINED', '', :hours_ago_20),
  (:quest_badminton, :profile_hugo, 'JOINED', '', :hours_ago_35),
  (:quest_badminton, :profile_chloe, 'JOINED', '', :hours_ago_34),
  (:quest_badminton, :profile_kwame, 'JOINED', '', :hours_ago_30),
  (:quest_badminton, :profile_ines, 'JOINED', '', :hours_ago_25),
  (:quest_boardgames, :profile_chloe, 'JOINED', '', :hours_ago_280),
  (:quest_boardgames, :profile_hugo, 'JOINED', '', :hours_ago_270),
  (:quest_predeparture, :profile_alex, 'JOINED', '', :hours_ago_300),
  (:quest_guide, :profile_chloe, 'JOINED', '', :hours_ago_190),
  (:quest_guide, :profile_mateo, 'JOINED', '', :hours_ago_180),
  (:quest_guide, :profile_hugo, 'JOINED', '', :hours_ago_150);

-- confirmations of the completed quests
INSERT INTO quest_completions (quest_id, participant_id, confirmation_status, created_at, confirmed_at) VALUES
  (:quest_flathunt, :profile_mateo, 'CONFIRMED', :hours_ago_902, :hours_ago_900),
  (:quest_clinic, :profile_kwame, 'CONFIRMED', :hours_ago_862, :hours_ago_861),
  (:quest_clinic, :profile_mateo, 'CONFIRMED', :hours_ago_862, :hours_ago_860),
  (:quest_boardgames, :profile_chloe, 'CONFIRMED', :hours_ago_99, :hours_ago_99),
  (:quest_boardgames, :profile_hugo, 'CONFIRMED', :hours_ago_99, :hours_ago_98),
  (:quest_predeparture, :profile_alex, 'CONFIRMED', :hours_ago_149, :hours_ago_148);

-- challenge contributions
-- capture: contribution_chloe
INSERT INTO quest_contributions (quest_id, participant_id, role, description, status, created_at, verified_at)
VALUES (:quest_guide, :profile_chloe, 'Study spots',
  'Ten cafés and libraries to study in, with opening hours, plugs and noise level.', 'VERIFIED', :hours_ago_120, :hours_ago_100) RETURNING id;

-- capture: contribution_mateo
INSERT INTO quest_contributions (quest_id, participant_id, role, description, status, created_at, verified_at)
VALUES (:quest_guide, :profile_mateo, 'Sports clubs',
  'University sports (SUAPS), football, badminton and climbing: prices and how to register.', 'VERIFIED', :hours_ago_110, :hours_ago_90) RETURNING id;

INSERT INTO quest_contributions (quest_id, participant_id, role, description, status, created_at, verified_at)
VALUES (:quest_guide, :profile_hugo, 'Libraries',
  'All university libraries with opening hours during exams, plus Les Champs Libres.', 'SUBMITTED', :hours_ago_10, NULL);

-- ===================================================================== QUEST CHAIN
-- capture: chain_first_month
INSERT INTO quest_chains (creator_id, title, description, city, emoji, status, created_at)
VALUES (:profile_lina, 'Your first month in Rennes',
  'Four steps that every newcomer goes through, each one run by a student who already did it: a place to live, the paperwork, new friends and the campus.',
  'Rennes', '🧭', 'ACTIVE', :hours_ago_1100) RETURNING id;

INSERT INTO quest_chain_items (chain_id, quest_id, position) VALUES
  (:chain_first_month, :quest_flathunt, 1),
  (:chain_first_month, :quest_clinic, 2),
  (:chain_first_month, :quest_welcome, 3),
  (:chain_first_month, :quest_rally, 4);

-- ===================================================================== QUEST-TO-KNOWLEDGE
-- capture: card_caf
INSERT INTO knowledge_cards (source_quest_id, author_id, title, summary, content, city, category, kind, school_id, publication_status, published_at, last_reviewed_at)
VALUES (:quest_clinic, :profile_yasmine,
  'Applying for CAF housing aid as an international student in Rennes',
  'What we learned filling in six CAF applications together: the order of the steps, the documents that block everything, and how long it really takes.',
  '{"duration": "About 2 months between the application and the first payment", "difficulties": ["You need a French bank account (RIB) before applying", "The visa must be validated online first", "Scanned documents are often refused if blurry"], "advice": ["Open the bank account in your first week", "Validate your visa before anything else", "Apply as soon as the lease is signed: aid is not paid retroactively for months before the application"], "documents": ["Lease or residence certificate", "French bank details (RIB)", "Passport and validated visa"], "websites": [{"label": "CAF (official)", "url": "https://www.caf.fr"}, {"label": "Online services for foreigners in France (official)", "url": "https://administration-etrangers-en-france.interieur.gouv.fr"}], "tips": [{"profile_id": 0, "name": "Kwame Mensah", "text": "Use the CAF mobile app to upload documents: photos taken with the app were accepted the first time."}]}',
  'Rennes', 'help_learn', 'paperwork', NULL, 'PUBLISHED', :hours_ago_850, NULL) RETURNING id;

INSERT INTO knowledge_contributors (card_id, profile_id) VALUES
  (:card_caf, :profile_yasmine),
  (:card_caf, :profile_kwame);

-- ===================================================================== REWARD LEDGER (history)
INSERT INTO point_transactions (profile_id, currency, amount, reason, source_key, source_quest_id, created_at) VALUES
  -- Sarah offered flat-hunting help and organised the board-game evening
  (:profile_sarah, 'XP', 60, 'Helped a student find housing', 'housing:' || :quest_flathunt, :quest_flathunt, :hours_ago_900),
  (:profile_sarah, 'CC', 25, 'Helped a student find housing', 'housing:' || :quest_flathunt, :quest_flathunt, :hours_ago_900),
  (:profile_sarah, 'XP', 30, 'Organised an activity that took place', 'organise:' || :quest_boardgames, :quest_boardgames, :hours_ago_98),
  (:profile_sarah, 'CC', 10, 'Organised an activity that took place', 'organise:' || :quest_boardgames, :quest_boardgames, :hours_ago_98),
  -- Yasmine ran the paperwork clinic and wrote the CAF card, Kwame added a tip
  (:profile_yasmine, 'XP', 40, 'Completed a help quest', 'help:' || :quest_clinic, :quest_clinic, :hours_ago_860),
  (:profile_yasmine, 'CC', 15, 'Completed a help quest', 'help:' || :quest_clinic, :quest_clinic, :hours_ago_860),
  (:profile_yasmine, 'XP', 30, 'Published a knowledge contribution', 'knowledge:' || :card_caf, :quest_clinic, :hours_ago_850),
  (:profile_yasmine, 'CC', 10, 'Published a knowledge contribution', 'knowledge:' || :card_caf, :quest_clinic, :hours_ago_850),
  (:profile_kwame, 'XP', 30, 'Published a knowledge contribution', 'knowledge:' || :card_caf, :quest_clinic, :hours_ago_840),
  (:profile_kwame, 'CC', 10, 'Published a knowledge contribution', 'knowledge:' || :card_caf, :quest_clinic, :hours_ago_840),
  -- board-game evening attendees
  (:profile_chloe, 'XP', 20, 'Attended a social activity', 'attend:' || :quest_boardgames, :quest_boardgames, :hours_ago_99),
  (:profile_chloe, 'CC', 5, 'Attended a social activity', 'attend:' || :quest_boardgames, :quest_boardgames, :hours_ago_99),
  (:profile_hugo, 'XP', 20, 'Attended a social activity', 'attend:' || :quest_boardgames, :quest_boardgames, :hours_ago_98),
  (:profile_hugo, 'CC', 5, 'Attended a social activity', 'attend:' || :quest_boardgames, :quest_boardgames, :hours_ago_98),
  -- verified chapters of the student guide
  (:profile_chloe, 'XP', 50, 'Verified challenge contribution', 'contribution:' || :contribution_chloe, :quest_guide, :hours_ago_100),
  (:profile_chloe, 'CC', 15, 'Verified challenge contribution', 'contribution:' || :contribution_chloe, :quest_guide, :hours_ago_100),
  (:profile_mateo, 'XP', 50, 'Verified challenge contribution', 'contribution:' || :contribution_mateo, :quest_guide, :hours_ago_90),
  (:profile_mateo, 'CC', 15, 'Verified challenge contribution', 'contribution:' || :contribution_mateo, :quest_guide, :hours_ago_90),
  -- the online pre-departure meetup: Lina organised it, Alex attended
  (:profile_lina, 'XP', 30, 'Organised an activity that took place', 'organise:' || :quest_predeparture, :quest_predeparture, :hours_ago_148),
  (:profile_lina, 'CC', 10, 'Organised an activity that took place', 'organise:' || :quest_predeparture, :quest_predeparture, :hours_ago_148),
  (:profile_alex, 'XP', 20, 'Attended a social activity', 'attend:' || :quest_predeparture, :quest_predeparture, :hours_ago_148),
  (:profile_alex, 'CC', 5, 'Attended a social activity', 'attend:' || :quest_predeparture, :quest_predeparture, :hours_ago_148);

-- ===================================================================== REWARDS SHOP (fictional partners)
INSERT INTO rewards (partner_name, title, description, emoji, coin_cost, stock, expiry_date, conditions, active) VALUES
  ('Le Petit Galet café (demo partner)', 'A free coffee', 'Any hot drink, on the house.', '☕', 15, 25, :days_ahead_60, 'Show the code at the counter. One per student per week. Demo coupon: not valid in real shops.', TRUE),
  ('Breizh Sports Hall (demo partner)', 'Free badminton session', 'One hour on a court with rackets.', '🏸', 30, 10, :days_ahead_90, 'Book 24 h in advance. Demo coupon: not valid in real shops.', TRUE),
  ('Crêperie Ty Breizh (demo partner)', '20 % off your galettes', 'On the whole menu, lunch and dinner.', '🥞', 25, 15, :days_ahead_45, 'Up to 4 people. Demo coupon: not valid in real shops.', TRUE),
  ('Ciné Ouest (demo partner)', '3 € off a cinema ticket', 'Any film, any day.', '🎬', 40, 20, :days_ahead_120, 'Student card required. Demo coupon: not valid in real shops.', TRUE),
  ('Librairie du Campus (demo partner)', '5 € book voucher', 'For any book or stationery over 15 €.', '📚', 50, 0, :days_ahead_90, 'Demo coupon: not valid in real shops.', TRUE);
