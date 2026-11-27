-- Fictional demo profiles, education, experiences and tags.

-- profiles
-- capture: profile_alex
INSERT INTO profiles (email, password_hash, role, full_name, headline, bio, avatar_emoji, avatar_color, origin_country, city_current, city_destination, languages, is_international, needs_visa, study_year, housing_status, arrival_stage, internship_status, created_at)
VALUES (
  'alex@demo.student',
  :password_hash,
  'student',
  'Alex Martin',
  'Incoming ENSAI student · moving to Rennes in January',
  'Maths grad from Montréal, landing in Rennes in January for the ENSAI engineering programme. Into statistics, Python and anything machine learning. Happy to help with maths homework!',
  '🦊',
  'sun',
  'Canada',
  'Montréal',
  'Rennes',
  '[
  "French",
  "English"
]',
  TRUE,
  TRUE,
  '1st year (incoming)',
  'looking',
  'before_arrival',
  'not_looking',
  :seeded_at
) RETURNING id;

-- capture: profile_sarah
INSERT INTO profiles (email, password_hash, role, full_name, headline, bio, avatar_emoji, avatar_color, origin_country, city_current, city_destination, languages, is_international, needs_visa, study_year, housing_status, arrival_stage, internship_status, created_at)
VALUES (
  'sarah@demo.student',
  :password_hash,
  'student',
  'Sarah Le Goff',
  '2nd-year ENSAI · off to Montréal in January',
  'Born in Brest, living in Rennes for 4 years. Found my flat in Villejean after three weeks of searching — happy to share every trick. I also run the ENSAI board games club. Leaving for an exchange semester in Montréal in January: my room, bike and tips are up for grabs.',
  '🐙',
  'mint',
  'France',
  'Rennes',
  '',
  '[
  "French",
  "English",
  "Breton (a bit)"
]',
  FALSE,
  FALSE,
  '2nd year',
  'found',
  'settled',
  'not_looking',
  :seeded_at
) RETURNING id;

-- capture: profile_yasmine
INSERT INTO profiles (email, password_hash, role, full_name, headline, bio, avatar_emoji, avatar_color, origin_country, city_current, city_destination, languages, is_international, needs_visa, study_year, housing_status, arrival_stage, internship_status, created_at)
VALUES (
  'yasmine@demo.student',
  :password_hash,
  'student',
  'Yasmine Benali',
  'Master''s student at Université de Rennes · paperwork pro',
  'Arrived from Rabat three years ago. Visa, titre de séjour, CAF, bank… I did it all (twice). Ask me anything about French paperwork.',
  '🌵',
  'tomato',
  'Morocco',
  'Rennes',
  '',
  '[
  "Arabic",
  "French",
  "English"
]',
  TRUE,
  TRUE,
  'Master 2',
  'found',
  'settled',
  'not_looking',
  :seeded_at
) RETURNING id;

-- capture: profile_lina
INSERT INTO profiles (email, password_hash, role, full_name, headline, bio, avatar_emoji, avatar_color, origin_country, city_current, city_destination, languages, is_international, needs_visa, study_year, housing_status, arrival_stage, internship_status, created_at)
VALUES (
  'lina@demo.student',
  :password_hash,
  'student',
  'Lina Tremblay',
  'Sciences Po Rennes · from Québec',
  'Québécoise in Bretagne since 2024. I went through the whole Canada → France student visa process and I''m happy to walk you through it.',
  '🐻',
  'sky',
  'Canada',
  'Rennes',
  '',
  '[
  "French",
  "English"
]',
  TRUE,
  TRUE,
  '3rd year',
  'found',
  'settled',
  'not_looking',
  :seeded_at
) RETURNING id;

-- capture: profile_mateo
INSERT INTO profiles (email, password_hash, role, full_name, headline, bio, avatar_emoji, avatar_color, origin_country, city_current, city_destination, languages, is_international, needs_visa, study_year, housing_status, arrival_stage, internship_status, created_at)
VALUES (
  'mateo@demo.student',
  :password_hash,
  'student',
  'Mateo García',
  'Erasmus at INSA Rennes · looking for a summer internship',
  'Computer engineering student from Madrid, here for an Erasmus year. Looking for a data or robotics internship next summer. I organise the Thursday football games!',
  '🐢',
  'lilac',
  'Spain',
  'Rennes',
  '',
  '[
  "Spanish",
  "English",
  "French"
]',
  TRUE,
  FALSE,
  '4th year (Erasmus)',
  'found',
  'just_arrived',
  'looking',
  :seeded_at
) RETURNING id;

-- capture: profile_chloe
INSERT INTO profiles (email, password_hash, role, full_name, headline, bio, avatar_emoji, avatar_color, origin_country, city_current, city_destination, languages, is_international, needs_visa, study_year, housing_status, arrival_stage, internship_status, created_at)
VALUES (
  'chloe@demo.student',
  :password_hash,
  'student',
  'Chloé Rousseau',
  '3rd-year ENSAI · ex-intern at Ouest Analytics',
  'Two internships in Rennes start-ups. I review CVs for fun (really).',
  '🦉',
  'pink',
  'France',
  'Rennes',
  '',
  '[
  "French",
  "English",
  "German"
]',
  FALSE,
  FALSE,
  '3rd year',
  'found',
  'settled',
  'found',
  :seeded_at
) RETURNING id;

-- capture: profile_kwame
INSERT INTO profiles (email, password_hash, role, full_name, headline, bio, avatar_emoji, avatar_color, origin_country, city_current, city_destination, languages, is_international, needs_visa, study_year, housing_status, arrival_stage, internship_status, created_at)
VALUES (
  'kwame@demo.student',
  :password_hash,
  'student',
  'Kwame Mensah',
  'MSc at Rennes School of Business · Accra → Rennes',
  'Marketing nerd and weekend chef. Got my internship through the RSB career fair.',
  '🦁',
  'sun',
  'Ghana',
  'Rennes',
  '',
  '[
  "English",
  "Twi",
  "French"
]',
  TRUE,
  TRUE,
  'MSc 2',
  'found',
  'settled',
  'found',
  :seeded_at
) RETURNING id;

-- capture: profile_hugo
INSERT INTO profiles (email, password_hash, role, full_name, headline, bio, avatar_emoji, avatar_color, origin_country, city_current, city_destination, languages, is_international, needs_visa, study_year, housing_status, arrival_stage, internship_status, created_at)
VALUES (
  'hugo@demo.student',
  :password_hash,
  'student',
  'Hugo Lefebvre',
  'Master''s in Data Science & ML at Université de Rennes',
  'Switched from computer science to ML. I can tell you what the master is really like.',
  '🐧',
  'mint',
  'France',
  'Rennes',
  '',
  '[
  "French",
  "English"
]',
  FALSE,
  FALSE,
  'Master 1',
  'found',
  'settled',
  'not_looking',
  :seeded_at
) RETURNING id;

-- capture: profile_ines
INSERT INTO profiles (email, password_hash, role, full_name, headline, bio, avatar_emoji, avatar_color, origin_country, city_current, city_destination, languages, is_international, needs_visa, study_year, housing_status, arrival_stage, internship_status, created_at)
VALUES (
  'ines@demo.student',
  :password_hash,
  'student',
  'Inès Moreau',
  'Rennes 2 · psychology & podcasts',
  'I host a small student podcast about life in Rennes. Ask me about the best cafés to study.',
  '🐝',
  'tomato',
  'France',
  'Rennes',
  '',
  '[
  "French",
  "English"
]',
  FALSE,
  FALSE,
  'Licence 3',
  'found',
  'settled',
  'not_looking',
  :seeded_at
) RETURNING id;

-- capture: profile_theo
INSERT INTO profiles (email, password_hash, role, full_name, headline, bio, avatar_emoji, avatar_color, origin_country, city_current, city_destination, languages, is_international, needs_visa, study_year, housing_status, arrival_stage, internship_status, created_at)
VALUES (
  'theo@demo.student',
  :password_hash,
  'student',
  'Théo Garnier',
  'ENSAI alumnus · data analyst in Paris',
  'Graduated from ENSAI in 2024, now in Paris. Happy to talk careers and internships.',
  '🐳',
  'sky',
  'France',
  'Paris',
  '',
  '[
  "French",
  "English"
]',
  FALSE,
  FALSE,
  'Alumnus',
  'found',
  'settled',
  'not_looking',
  :seeded_at
) RETURNING id;

-- capture: profile_camille
INSERT INTO profiles (email, password_hash, role, full_name, headline, bio, avatar_emoji, avatar_color, origin_country, city_current, city_destination, languages, is_international, needs_visa, study_year, housing_status, arrival_stage, internship_status, created_at)
VALUES (
  'camille@demo.student',
  :password_hash,
  'admin',
  'Camille Robert',
  'Community moderator',
  'I review the schools and companies proposed by the community.',
  '🛡️',
  'lilac',
  'France',
  'Rennes',
  '',
  '[
  "French",
  "English"
]',
  FALSE,
  FALSE,
  '',
  'not_needed',
  'settled',
  'not_looking',
  :seeded_at
) RETURNING id;

-- education_records
INSERT INTO education_records (profile_id, school_id, programme, status, start_year, end_year, attendance_verified) VALUES
  (:profile_alex, :school_udem, 'BSc — Mathematics', 'PAST', 2023, 2026, FALSE),
  (:profile_alex, :school_ensai, 'Engineering degree — Statistics & Data Science', 'CURRENT', 2027, 2029, FALSE),
  (:profile_alex, :school_ur, 'Master — Data Science & Machine Learning', 'TARGET', 2029, 2031, FALSE),
  (:profile_sarah, :school_ur, 'Licence — Mathematics', 'PAST', 2021, 2024, FALSE),
  (:profile_sarah, :school_ensai, 'Engineering degree — Statistics & Data Science', 'CURRENT', 2024, 2027, FALSE),
  (:profile_yasmine, :school_um5, 'Licence — Economics', 'PAST', 2020, 2023, FALSE),
  (:profile_yasmine, :school_ur, 'Master — Applied Economics', 'CURRENT', 2024, 2026, FALSE),
  (:profile_lina, :school_laval, 'Bachelor — Political Science', 'PAST', 2021, 2024, FALSE),
  (:profile_lina, :school_scpo, 'Diploma — Political Science & Public Policy', 'CURRENT', 2024, 2026, FALSE),
  (:profile_mateo, :school_ucm, 'Grado — Computer Engineering', 'PAST', 2022, 2025, FALSE),
  (:profile_mateo, :school_insa, 'Engineering — Computer Science (Erasmus)', 'CURRENT', 2026, 2027, FALSE),
  (:profile_chloe, :school_ensai, 'Engineering degree — Statistics & Data Science', 'CURRENT', 2023, 2026, FALSE),
  (:profile_kwame, :school_ug, 'BSc — Business Administration', 'PAST', 2019, 2023, FALSE),
  (:profile_kwame, :school_rsb, 'MSc — International Marketing', 'CURRENT', 2025, 2027, FALSE),
  (:profile_hugo, :school_ur, 'Licence — Computer Science', 'PAST', 2022, 2025, FALSE),
  (:profile_hugo, :school_ur, 'Master — Data Science & Machine Learning', 'CURRENT', 2025, 2027, FALSE),
  (:profile_ines, :school_r2, 'Licence — Psychology', 'CURRENT', 2024, 2027, FALSE),
  (:profile_theo, :school_ensai, 'Engineering degree — Statistics & Data Science', 'PAST', 2021, 2024, FALSE);

-- experiences
INSERT INTO experiences (profile_id, company_id, title, kind, field, year, description) VALUES
  (:profile_chloe, :company_ouest, 'Data Science intern', 'internship', 'Data science', 2025, 'Built churn models and dashboards for regional clients.'),
  (:profile_chloe, :company_breizh, 'Statistics assistant', 'internship', 'Statistics', 2024, 'Analysed bike-sharing usage data.'),
  (:profile_kwame, :company_cidre, 'Marketing analyst intern', 'internship', 'Marketing', 2026, 'Growth experiments and A/B tests for a SaaS product.'),
  (:profile_theo, :company_seine, 'Data analyst intern', 'internship', 'Data science', 2023, 'Forecasting for retail clients.');

-- profile_tags
INSERT INTO profile_tags (profile_id, tag_id, intent) VALUES
  (:profile_alex, :tag_statistics, 'INTERESTED_IN'),
  (:profile_alex, :tag_python, 'INTERESTED_IN'),
  (:profile_alex, :tag_machine_learning, 'INTERESTED_IN'),
  (:profile_alex, :tag_ai, 'INTERESTED_IN'),
  (:profile_alex, :tag_mathematics, 'CAN_HELP'),
  (:profile_alex, :tag_python, 'CAN_HELP'),
  (:profile_alex, :tag_housing, 'SEEKING'),
  (:profile_alex, :tag_administration, 'SEEKING'),
  (:profile_alex, :tag_student_life, 'SEEKING'),
  (:profile_sarah, :tag_housing, 'CAN_HELP'),
  (:profile_sarah, :tag_student_life, 'CAN_HELP'),
  (:profile_sarah, :tag_statistics, 'CAN_HELP'),
  (:profile_sarah, :tag_machine_learning, 'INTERESTED_IN'),
  (:profile_sarah, :tag_python, 'INTERESTED_IN'),
  (:profile_sarah, :tag_data_viz, 'INTERESTED_IN'),
  (:profile_yasmine, :tag_administration, 'CAN_HELP'),
  (:profile_yasmine, :tag_housing, 'CAN_HELP'),
  (:profile_yasmine, :tag_economics, 'CAN_HELP'),
  (:profile_yasmine, :tag_statistics, 'INTERESTED_IN'),
  (:profile_yasmine, :tag_cooking, 'INTERESTED_IN'),
  (:profile_lina, :tag_administration, 'CAN_HELP'),
  (:profile_lina, :tag_student_life, 'CAN_HELP'),
  (:profile_lina, :tag_politics, 'INTERESTED_IN'),
  (:profile_lina, :tag_languages, 'INTERESTED_IN'),
  (:profile_lina, :tag_music, 'INTERESTED_IN'),
  (:profile_mateo, :tag_student_life, 'CAN_HELP'),
  (:profile_mateo, :tag_python, 'CAN_HELP'),
  (:profile_mateo, :tag_internship, 'SEEKING'),
  (:profile_mateo, :tag_machine_learning, 'INTERESTED_IN'),
  (:profile_mateo, :tag_robotics, 'INTERESTED_IN'),
  (:profile_mateo, :tag_sport, 'INTERESTED_IN'),
  (:profile_chloe, :tag_internship, 'CAN_HELP'),
  (:profile_chloe, :tag_statistics, 'CAN_HELP'),
  (:profile_chloe, :tag_python, 'CAN_HELP'),
  (:profile_chloe, :tag_machine_learning, 'INTERESTED_IN'),
  (:profile_chloe, :tag_ai, 'INTERESTED_IN'),
  (:profile_chloe, :tag_data_viz, 'INTERESTED_IN'),
  (:profile_kwame, :tag_internship, 'CAN_HELP'),
  (:profile_kwame, :tag_administration, 'CAN_HELP'),
  (:profile_kwame, :tag_marketing, 'INTERESTED_IN'),
  (:profile_kwame, :tag_finance, 'INTERESTED_IN'),
  (:profile_kwame, :tag_cooking, 'INTERESTED_IN'),
  (:profile_hugo, :tag_orientation, 'CAN_HELP'),
  (:profile_hugo, :tag_machine_learning, 'CAN_HELP'),
  (:profile_hugo, :tag_python, 'CAN_HELP'),
  (:profile_hugo, :tag_ai, 'INTERESTED_IN'),
  (:profile_hugo, :tag_statistics, 'INTERESTED_IN'),
  (:profile_ines, :tag_student_life, 'CAN_HELP'),
  (:profile_ines, :tag_housing, 'CAN_HELP'),
  (:profile_ines, :tag_psychology, 'INTERESTED_IN'),
  (:profile_ines, :tag_music, 'INTERESTED_IN'),
  (:profile_ines, :tag_photography, 'INTERESTED_IN'),
  (:profile_theo, :tag_housing, 'CAN_HELP'),
  (:profile_theo, :tag_internship, 'CAN_HELP'),
  (:profile_theo, :tag_orientation, 'CAN_HELP'),
  (:profile_theo, :tag_statistics, 'INTERESTED_IN'),
  (:profile_theo, :tag_sql, 'INTERESTED_IN');
