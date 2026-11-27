-- Demo catalog and tags.

-- tags
-- capture: tag_housing
INSERT INTO tags (slug, label, kind)
VALUES (
  'housing',
  'Housing',
  'need'
) RETURNING id;

-- capture: tag_administration
INSERT INTO tags (slug, label, kind)
VALUES (
  'administration',
  'Paperwork',
  'need'
) RETURNING id;

-- capture: tag_orientation
INSERT INTO tags (slug, label, kind)
VALUES (
  'orientation',
  'Orientation',
  'need'
) RETURNING id;

-- capture: tag_internship
INSERT INTO tags (slug, label, kind)
VALUES (
  'internship',
  'Internship',
  'need'
) RETURNING id;

-- capture: tag_student_life
INSERT INTO tags (slug, label, kind)
VALUES (
  'student_life',
  'Student life',
  'need'
) RETURNING id;

-- capture: tag_mathematics
INSERT INTO tags (slug, label, kind)
VALUES (
  'mathematics',
  'Mathematics',
  'skill'
) RETURNING id;

-- capture: tag_statistics
INSERT INTO tags (slug, label, kind)
VALUES (
  'statistics',
  'Statistics',
  'skill'
) RETURNING id;

-- capture: tag_python
INSERT INTO tags (slug, label, kind)
VALUES (
  'python',
  'Python',
  'skill'
) RETURNING id;

-- capture: tag_machine_learning
INSERT INTO tags (slug, label, kind)
VALUES (
  'machine-learning',
  'Machine Learning',
  'skill'
) RETURNING id;

-- capture: tag_ai
INSERT INTO tags (slug, label, kind)
VALUES (
  'ai',
  'AI',
  'skill'
) RETURNING id;

-- capture: tag_data_viz
INSERT INTO tags (slug, label, kind)
VALUES (
  'data-viz',
  'Data viz',
  'skill'
) RETURNING id;

-- capture: tag_sql
INSERT INTO tags (slug, label, kind)
VALUES (
  'sql',
  'SQL',
  'skill'
) RETURNING id;

-- capture: tag_economics
INSERT INTO tags (slug, label, kind)
VALUES (
  'economics',
  'Economics',
  'skill'
) RETURNING id;

-- capture: tag_marketing
INSERT INTO tags (slug, label, kind)
VALUES (
  'marketing',
  'Marketing',
  'skill'
) RETURNING id;

-- capture: tag_finance
INSERT INTO tags (slug, label, kind)
VALUES (
  'finance',
  'Finance',
  'skill'
) RETURNING id;

-- capture: tag_politics
INSERT INTO tags (slug, label, kind)
VALUES (
  'politics',
  'Politics',
  'skill'
) RETURNING id;

-- capture: tag_psychology
INSERT INTO tags (slug, label, kind)
VALUES (
  'psychology',
  'Psychology',
  'skill'
) RETURNING id;

-- capture: tag_robotics
INSERT INTO tags (slug, label, kind)
VALUES (
  'robotics',
  'Robotics',
  'skill'
) RETURNING id;

-- capture: tag_music
INSERT INTO tags (slug, label, kind)
VALUES (
  'music',
  'Music',
  'skill'
) RETURNING id;

-- capture: tag_photography
INSERT INTO tags (slug, label, kind)
VALUES (
  'photography',
  'Photography',
  'skill'
) RETURNING id;

-- capture: tag_sport
INSERT INTO tags (slug, label, kind)
VALUES (
  'sport',
  'Sport',
  'skill'
) RETURNING id;

-- capture: tag_cooking
INSERT INTO tags (slug, label, kind)
VALUES (
  'cooking',
  'Cooking',
  'skill'
) RETURNING id;

-- capture: tag_languages
INSERT INTO tags (slug, label, kind)
VALUES (
  'languages',
  'Languages',
  'skill'
) RETURNING id;

-- schools
-- capture: school_ensai
INSERT INTO schools (name, short_name, city, country, lat, lng, website, description, school_type, fields, emoji, created_at)
VALUES (
  'ENSAI — École nationale de la statistique et de l''analyse de l''information',
  'ENSAI',
  'Rennes',
  'France',
  48.0507,
  -1.7425,
  'https://ensai.fr',
  'Engineering school specialised in statistics, data science and economics. Campus de Ker Lann in Bruz, about 15 minutes south of Rennes by train or bus.',
  'engineering_school',
  '[
  "Statistics",
  "Data Science",
  "Economics"
]',
  '📊',
  :seeded_at
) RETURNING id;

-- capture: school_ur
INSERT INTO schools (name, short_name, city, country, lat, lng, website, description, school_type, fields, emoji, created_at)
VALUES (
  'Université de Rennes',
  'Univ. Rennes',
  'Rennes',
  'France',
  48.1167,
  -1.6386,
  'https://www.univ-rennes.fr',
  'Large multidisciplinary public university. The Beaulieu campus hosts sciences and engineering; law and economics are in the city centre.',
  'university',
  '[
  "Mathematics",
  "Computer Science",
  "Economics",
  "Law",
  "Biology"
]',
  '🎓',
  :seeded_at
) RETURNING id;

-- capture: school_r2
INSERT INTO schools (name, short_name, city, country, lat, lng, website, description, school_type, fields, emoji, created_at)
VALUES (
  'Université Rennes 2',
  'Rennes 2',
  'Rennes',
  'France',
  48.1186,
  -1.7029,
  'https://www.univ-rennes2.fr',
  'University for arts, humanities, languages and social sciences, on the Villejean campus (metro line a).',
  'university',
  '[
  "Psychology",
  "Arts",
  "Languages",
  "Humanities",
  "Sport sciences"
]',
  '🎨',
  :seeded_at
) RETURNING id;

-- capture: school_insa
INSERT INTO schools (name, short_name, city, country, lat, lng, website, description, school_type, fields, emoji, created_at)
VALUES (
  'INSA Rennes',
  'INSA Rennes',
  'Rennes',
  'France',
  48.1225,
  -1.626,
  'https://www.insa-rennes.fr',
  'Public engineering school on the Beaulieu campus, with a five-year integrated programme.',
  'engineering_school',
  '[
  "Computer Science",
  "Electronics",
  "Civil Engineering",
  "Mathematics"
]',
  '⚙️',
  :seeded_at
) RETURNING id;

-- capture: school_scpo
INSERT INTO schools (name, short_name, city, country, lat, lng, website, description, school_type, fields, emoji, created_at)
VALUES (
  'Sciences Po Rennes',
  'Sciences Po Rennes',
  'Rennes',
  'France',
  48.1145,
  -1.6625,
  'https://www.sciencespo-rennes.fr',
  'Institute of political studies near the Thabor park.',
  'grande_ecole',
  '[
  "Political Science",
  "Public Policy",
  "International Relations"
]',
  '🏛️',
  :seeded_at
) RETURNING id;

-- capture: school_rsb
INSERT INTO schools (name, short_name, city, country, lat, lng, website, description, school_type, fields, emoji, created_at)
VALUES (
  'Rennes School of Business',
  'RSB',
  'Rennes',
  'France',
  48.117,
  -1.691,
  'https://www.rennes-sb.com',
  'International business school with a very international student body.',
  'business_school',
  '[
  "Business",
  "Marketing",
  "Finance"
]',
  '💼',
  :seeded_at
) RETURNING id;

-- capture: school_udem
INSERT INTO schools (name, short_name, city, country, lat, lng, website, description, school_type, fields, emoji, created_at)
VALUES (
  'Université de Montréal',
  'UdeM',
  'Montréal',
  'Canada',
  45.5048,
  -73.6132,
  'https://www.umontreal.ca',
  'French-speaking university in Montréal.',
  'university',
  '[
  "Mathematics",
  "Medicine",
  "Arts"
]',
  '🍁',
  :seeded_at
) RETURNING id;

-- capture: school_laval
INSERT INTO schools (name, short_name, city, country, lat, lng, website, description, school_type, fields, emoji, created_at)
VALUES (
  'Université Laval',
  'Laval',
  'Québec',
  'Canada',
  46.7817,
  -71.2747,
  'https://www.ulaval.ca',
  'French-speaking university in Québec City.',
  'university',
  '[
  "Political Science",
  "Law"
]',
  '❄️',
  :seeded_at
) RETURNING id;

-- capture: school_ucm
INSERT INTO schools (name, short_name, city, country, lat, lng, website, description, school_type, fields, emoji, created_at)
VALUES (
  'Universidad Complutense de Madrid',
  'UCM',
  'Madrid',
  'Spain',
  40.4486,
  -3.728,
  'https://www.ucm.es',
  'Large public university in Madrid.',
  'university',
  '[
  "Computer Science",
  "Medicine",
  "Law"
]',
  '🌞',
  :seeded_at
) RETURNING id;

-- capture: school_um5
INSERT INTO schools (name, short_name, city, country, lat, lng, website, description, school_type, fields, emoji, created_at)
VALUES (
  'Université Mohammed V de Rabat',
  'UM5',
  'Rabat',
  'Morocco',
  33.9986,
  -6.853,
  'https://www.um5.ac.ma',
  'Public university in Rabat.',
  'university',
  '[
  "Economics",
  "Law",
  "Sciences"
]',
  '🌴',
  :seeded_at
) RETURNING id;

-- capture: school_ug
INSERT INTO schools (name, short_name, city, country, lat, lng, website, description, school_type, fields, emoji, created_at)
VALUES (
  'University of Ghana',
  'UG',
  'Accra',
  'Ghana',
  5.6506,
  -0.1962,
  'https://www.ug.edu.gh',
  'Public university in Accra.',
  'university',
  '[
  "Business",
  "Sciences"
]',
  '🌍',
  :seeded_at
) RETURNING id;

-- programmes
INSERT INTO programmes (school_id, name, level, field, description) VALUES
  (:school_ensai, 'Engineering degree — Statistics & Data Science', 'Engineering', 'Data Science', ''),
  (:school_ensai, 'Master — Statistics for Smart Data', 'Master', 'Statistics', ''),
  (:school_ur, 'Licence — Mathematics', 'Bachelor', 'Mathematics', ''),
  (:school_ur, 'Licence — Computer Science', 'Bachelor', 'Computer Science', ''),
  (:school_ur, 'Master — Data Science & Machine Learning', 'Master', 'Data Science', ''),
  (:school_ur, 'Master — Applied Economics', 'Master', 'Economics', ''),
  (:school_r2, 'Licence — Psychology', 'Bachelor', 'Psychology', ''),
  (:school_r2, 'Master — Digital Humanities', 'Master', 'Humanities', ''),
  (:school_insa, 'Engineering — Computer Science', 'Engineering', 'Computer Science', ''),
  (:school_insa, 'Engineering — Applied Mathematics', 'Engineering', 'Mathematics', ''),
  (:school_scpo, 'Diploma — Political Science & Public Policy', 'Master', 'Political Science', ''),
  (:school_rsb, 'Bachelor — International Business', 'Bachelor', 'Business', ''),
  (:school_rsb, 'MSc — International Marketing', 'Master', 'Marketing', ''),
  (:school_udem, 'BSc — Mathematics', 'Bachelor', 'Mathematics', ''),
  (:school_laval, 'Bachelor — Political Science', 'Bachelor', 'Political Science', ''),
  (:school_ucm, 'Grado — Computer Engineering', 'Bachelor', 'Computer Science', ''),
  (:school_um5, 'Licence — Economics', 'Bachelor', 'Economics', ''),
  (:school_ug, 'BSc — Business Administration', 'Bachelor', 'Business', '');

-- companies
-- capture: company_ouest
INSERT INTO companies (name, city, country, website, sector, description)
VALUES (
  'Ouest Analytics',
  'Rennes',
  'France',
  'https://ouest-analytics.example',
  'Data consulting',
  'Fictional data consulting studio used for the demo.'
) RETURNING id;

-- capture: company_breizh
INSERT INTO companies (name, city, country, website, sector, description)
VALUES (
  'Breizh Mobility Lab',
  'Rennes',
  'France',
  'https://breizh-mobility.example',
  'Mobility startup',
  'Fictional mobility startup used for the demo.'
) RETURNING id;

-- capture: company_cidre
INSERT INTO companies (name, city, country, website, sector, description)
VALUES (
  'Cidre & Code',
  'Rennes',
  'France',
  'https://cidre-code.example',
  'Software studio',
  'Fictional software studio used for the demo.'
) RETURNING id;

-- capture: company_seine
INSERT INTO companies (name, city, country, website, sector, description)
VALUES (
  'Seine Data',
  'Paris',
  'France',
  'https://seine-data.example',
  'Analytics',
  'Fictional analytics company used for the demo.'
) RETURNING id;
