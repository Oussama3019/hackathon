-- Fictional forum, contacts and moderation queue.

-- questions
-- capture: question_1
INSERT INTO questions (author_id, title, body, category, tags, city, school_id, created_at)
VALUES (
  :profile_mateo,
  'How can I find accommodation in Rennes before arriving?',
  'I''m coming from Madrid for an Erasmus year and I can''t visit flats before I arrive. Which platforms are reliable, and how do you avoid scams when you''re abroad?',
  'housing',
  '[
  "rennes",
  "flatshare",
  "erasmus"
]',
  'Rennes',
  NULL,
  :hours_ago_2280
) RETURNING id;

-- capture: question_2
INSERT INTO questions (author_id, title, body, category, tags, city, school_id, created_at)
VALUES (
  :profile_kwame,
  'How do I apply for CAF as an international student?',
  'I''ve signed my lease in Rennes. Can I get the housing allowance with a student visa, and which documents did you need?',
  'administration',
  '[
  "caf",
  "housing-aid",
  "visa"
]',
  'Rennes',
  NULL,
  :hours_ago_1440
) RETURNING id;

-- capture: question_3
INSERT INTO questions (author_id, title, body, category, tags, city, school_id, created_at)
VALUES (
  :profile_ines,
  'Is a mathematics degree sufficient for the Data Science & ML Master?',
  'I''m considering a switch. Is a maths bachelor enough to apply, or do they expect a lot of programming?',
  'academic',
  '[
  "master",
  "machine-learning",
  "admissions"
]',
  NULL,
  :school_ur,
  :hours_ago_720
) RETURNING id;

-- capture: question_4
INSERT INTO questions (author_id, title, body, category, tags, city, school_id, created_at)
VALUES (
  :profile_mateo,
  'How did you find your first internship in Rennes?',
  'I''m looking for a data or robotics internship next summer. Where do Rennes students usually find offers?',
  'internship',
  '[
  "internship",
  "data",
  "rennes"
]',
  'Rennes',
  NULL,
  :hours_ago_480
) RETURNING id;

-- capture: question_5
INSERT INTO questions (author_id, title, body, category, tags, city, school_id, created_at)
VALUES (
  :profile_alex,
  'What associations are available at ENSAI?',
  'I''m arriving in January. Which clubs and associations would you recommend to meet people quickly?',
  'student_life',
  '[
  "ensai",
  "associations",
  "newcomer"
]',
  NULL,
  :school_ensai,
  :hours_ago_72
) RETURNING id;

-- answers
-- capture: answer_1
INSERT INTO answers (question_id, author_id, body, source_url, created_at)
VALUES (
  :question_1,
  :profile_sarah,
  'I found mine from Brest without visiting first. 1) Create your DossierFacile file so landlords trust you. 2) Get a Visale guarantee if you have no French guarantor. 3) Ask for a video call visit and never pay before signing. 4) Look around metro line a (Villejean, centre): easy for every campus. If you''re at ENSAI, near the train station is perfect.',
  NULL,
  :hours_ago_2275
) RETURNING id;

-- capture: answer_2
INSERT INTO answers (question_id, author_id, body, source_url, created_at)
VALUES (
  :question_1,
  :profile_ines,
  'Flatshares are a great first step: you get furniture, friends and less paperwork. Many students post rooms in January when people leave for internships.',
  NULL,
  :hours_ago_2268
) RETURNING id;

-- capture: answer_3
INSERT INTO answers (question_id, author_id, body, source_url, created_at)
VALUES (
  :question_1,
  :profile_theo,
  'Apply to the Crous residences as early as possible, even as a backup.',
  NULL,
  :hours_ago_2261
) RETURNING id;

-- capture: answer_4
INSERT INTO answers (question_id, author_id, body, source_url, created_at)
VALUES (
  :question_2,
  :profile_yasmine,
  'Yes! Apply on caf.fr once you have your lease and a French bank account. I needed my lease, my RIB, passport and validated visa. Things change, so check the list on caf.fr — and be patient, the first payment took about two months for me.',
  'https://www.caf.fr',
  :hours_ago_1435
) RETURNING id;

-- capture: answer_5
INSERT INTO answers (question_id, author_id, body, source_url, created_at)
VALUES (
  :question_2,
  :profile_lina,
  'Validate your VLS-TS first: the CAF asked me for the validation proof.',
  NULL,
  :hours_ago_1428
) RETURNING id;

-- capture: answer_6
INSERT INTO answers (question_id, author_id, body, source_url, created_at)
VALUES (
  :question_3,
  :profile_hugo,
  'A maths background is a strength for the theory courses. Do a couple of Python projects before applying so you''re comfortable with the practical sessions. Admission requirements are on the official programme page — always check there.',
  NULL,
  :hours_ago_715
) RETURNING id;

-- capture: answer_7
INSERT INTO answers (question_id, author_id, body, source_url, created_at)
VALUES (
  :question_4,
  :profile_chloe,
  'Both of mine came from the school''s career fair + a spontaneous application. Rennes has a lot of data and mobility start-ups: make a list, write a short tailored email, follow up after a week. Happy to review your CV!',
  NULL,
  :hours_ago_475
) RETURNING id;

-- capture: answer_8
INSERT INTO answers (question_id, author_id, body, source_url, created_at)
VALUES (
  :question_4,
  :profile_kwame,
  'LinkedIn alerts + the career centre''s job board. Also go to meetups, people hire through them.',
  NULL,
  :hours_ago_468
) RETURNING id;

-- capture: answer_9
INSERT INTO answers (question_id, author_id, body, source_url, created_at)
VALUES (
  :question_5,
  :profile_sarah,
  'The student union (BDE) organises the welcome events — go to all of them! There''s also a sports association, a music club and my board games club on Wednesday evenings 🎲',
  NULL,
  :hours_ago_67
) RETURNING id;

-- capture: answer_10
INSERT INTO answers (question_id, author_id, body, source_url, created_at)
VALUES (
  :question_5,
  :profile_chloe,
  'Join the data science club if you like ML: we do Kaggle-style challenges.',
  NULL,
  :hours_ago_60
) RETURNING id;

-- votes
INSERT INTO votes (answer_id, profile_id) VALUES
  (:answer_1, :profile_yasmine),
  (:answer_1, :profile_lina),
  (:answer_1, :profile_mateo),
  (:answer_1, :profile_chloe),
  (:answer_1, :profile_kwame),
  (:answer_1, :profile_hugo),
  (:answer_2, :profile_sarah),
  (:answer_2, :profile_yasmine),
  (:answer_2, :profile_lina),
  (:answer_3, :profile_sarah),
  (:answer_4, :profile_sarah),
  (:answer_4, :profile_lina),
  (:answer_4, :profile_mateo),
  (:answer_4, :profile_chloe),
  (:answer_4, :profile_kwame),
  (:answer_5, :profile_sarah),
  (:answer_5, :profile_yasmine),
  (:answer_6, :profile_sarah),
  (:answer_6, :profile_yasmine),
  (:answer_6, :profile_lina),
  (:answer_6, :profile_mateo),
  (:answer_7, :profile_sarah),
  (:answer_7, :profile_yasmine),
  (:answer_7, :profile_lina),
  (:answer_7, :profile_mateo),
  (:answer_8, :profile_sarah),
  (:answer_8, :profile_yasmine),
  (:answer_9, :profile_yasmine),
  (:answer_9, :profile_lina),
  (:answer_9, :profile_mateo),
  (:answer_10, :profile_sarah);

-- connections
-- capture: connection_1
INSERT INTO connections (requester_id, recipient_id, message, need, status, created_at, responded_at)
VALUES (
  :profile_mateo,
  :profile_alex,
  'Hey Alex! I saw you''re also new in Rennes 🙂 A group of international students meets at the Thabor park on Saturdays — want to join when you arrive?',
  'student_life',
  'PENDING',
  :hours_ago_20,
  NULL
) RETURNING id;

-- capture: connection_2
INSERT INTO connections (requester_id, recipient_id, message, need, status, created_at, responded_at)
VALUES (
  :profile_alex,
  :profile_hugo,
  'Hi Hugo, I''m aiming for the Data Science & ML master after ENSAI. Could I ask you a few questions about it?',
  'orientation',
  'ACCEPTED',
  :hours_ago_96,
  :hours_ago_72
) RETURNING id;

-- messages
INSERT INTO messages (connection_id, sender_id, body, created_at) VALUES
  (:connection_2, :profile_alex, 'Hi Hugo, I''m aiming for the Data Science & ML master after ENSAI. Could I ask you a few questions about it?', :hours_ago_96),
  (:connection_2, :profile_hugo, 'Sure! The first semester is heavy on optimisation and probability, your maths degree will help a lot.', :hours_ago_72),
  (:connection_2, :profile_alex, 'Great, thanks! Is it worth doing a Kaggle project before applying?', :hours_ago_48);

-- submissions
-- capture: submission_1
INSERT INTO submissions (submitter_id, kind, payload, status, review_note, created_at)
VALUES (
  :profile_chloe,
  'company',
  '{
  "kind": "company",
  "name": "Rennes Data Hub",
  "city": "Rennes",
  "country": "France",
  "website": "https://rennes-data-hub.example",
  "sector": "Data community",
  "description": "Fictional coworking space and meetup venue for data people."
}',
  'PENDING',
  '',
  :hours_ago_48
) RETURNING id;

-- capture: submission_2
INSERT INTO submissions (submitter_id, kind, payload, status, review_note, created_at)
VALUES (
  :profile_mateo,
  'school',
  '{
  "kind": "school",
  "name": "INSA de Rennes",
  "city": "Rennes",
  "country": "France",
  "website": "https://www.insa-rennes.fr",
  "school_type": "engineering_school",
  "description": "Engineering school on the Beaulieu campus."
}',
  'PENDING',
  '',
  :hours_ago_24
) RETURNING id;

-- submission_sources
INSERT INTO submission_sources (submission_id, url, label) VALUES
  (:submission_1, 'https://rennes-data-hub.example/about', 'Official website'),
  (:submission_2, 'https://www.insa-rennes.fr', 'Official website');

-- Link accepted answers after the answers have been inserted.
UPDATE questions SET accepted_answer_id = :answer_1 WHERE id = :question_1;
UPDATE questions SET accepted_answer_id = :answer_4 WHERE id = :question_2;
UPDATE questions SET accepted_answer_id = :answer_7 WHERE id = :question_4;
