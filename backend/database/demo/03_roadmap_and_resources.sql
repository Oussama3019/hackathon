-- Task templates and guides for the Rennes demo.

-- task_templates
INSERT INTO task_templates (key, title, description, category, conditions, need, resource_slugs, sort_order, due_in_days) VALUES
  ('confirm_admission', 'Confirm your admission & enrol', 'Accept your offer, then complete the administrative enrolment on your school''s portal. Keep the enrolment certificate: you will need it for the visa, the bank and the CAF.', 'Academic', '{
  "has_current_school": [
    true
  ],
  "arrival_stage": [
    "before_arrival"
  ]
}', 'orientation', '[
  "university-registration"
]', 10, 14),
  ('pay_cvec', 'Pay the CVEC student contribution', 'The CVEC is paid once a year before enrolment. Your school will ask for the certificate.', 'Administration', '{
  "has_current_school": [
    true
  ],
  "arrival_stage": [
    "before_arrival",
    "just_arrived"
  ]
}', 'administration', '[
  "university-registration"
]', 12, 21),
  ('visa_documents', 'Prepare your student visa application', 'Gather your documents and book your appointment. Start early: appointments can take weeks.', 'Administration', '{
  "needs_visa": [
    true
  ],
  "arrival_stage": [
    "before_arrival"
  ]
}', 'administration', '[
  "visa-vls-ts"
]', 15, 21),
  ('validate_visa', 'Validate your long-stay visa online', 'A VLS-TS must be validated online within three months of arriving in France.', 'Administration', '{
  "needs_visa": [
    true
  ],
  "arrival_stage": [
    "just_arrived"
  ]
}', 'administration', '[
  "visa-vls-ts"
]', 15, 60),
  ('find_accommodation', 'Find accommodation', 'Build your rental file, find a guarantor and start visiting. Students who already found a place in your city can help a lot.', 'Housing', '{
  "housing_status": [
    "looking"
  ]
}', 'housing', '[
  "rennes-housing-tips",
  "housing-platforms",
  "dossier-locatif",
  "guarantor-visale"
]', 20, 30),
  ('health_insurance', 'Register for French health insurance', 'International students register with the French Assurance Maladie on a dedicated website.', 'Healthcare', '{
  "is_international": [
    true
  ],
  "arrival_stage": [
    "before_arrival",
    "just_arrived"
  ]
}', 'administration', '[
  "health-insurance"
]', 30, NULL),
  ('bank_account', 'Open a French bank account', 'You need a French IBAN for rent, the CAF and your phone plan.', 'Money', '{
  "is_international": [
    true
  ],
  "arrival_stage": [
    "before_arrival",
    "just_arrived"
  ]
}', 'administration', '[
  "bank-account"
]', 40, NULL),
  ('apply_caf', 'Apply for housing aid (CAF)', 'Once you have a lease, you can apply for the housing allowance online.', 'Money', '{
  "housing_status": [
    "looking",
    "found"
  ],
  "arrival_stage": [
    "before_arrival",
    "just_arrived"
  ]
}', 'administration', '[
  "caf-housing-aid"
]', 50, NULL),
  ('transport_card', 'Get your public transport card', 'Metro, buses and bikes run on the same card. Under-26 subscriptions are much cheaper.', 'City', '{
  "city": [
    "Rennes"
  ],
  "arrival_stage": [
    "before_arrival",
    "just_arrived"
  ]
}', 'student_life', '[
  "rennes-city-guide"
]', 60, NULL),
  ('student_associations', 'Discover student associations', 'Associations are the fastest way to make friends. Most of them recruit in the first weeks.', 'Integration', '{
  "arrival_stage": [
    "before_arrival",
    "just_arrived"
  ]
}', 'student_life', '[
  "rennes-city-guide"
]', 70, NULL),
  ('internship_cv', 'Polish your CV for French recruiters', 'One page, a short summary, your skills up front. Ask a student who already did an internship to review it.', 'Career', '{
  "internship_status": [
    "looking"
  ]
}', 'internship', '[
  "internship-guide"
]', 80, 14),
  ('internship_apply', 'Apply to 5 internship offers', 'Mix job boards, your school''s career centre and spontaneous applications.', 'Career', '{
  "internship_status": [
    "looking"
  ]
}', 'internship', '[
  "internship-guide"
]', 85, 45),
  ('explore_target', 'Talk to a student from your target school', 'Nothing beats a coffee with someone already in the programme you are aiming for.', 'Orientation', '{
  "has_target_school": [
    true
  ]
}', 'orientation', '[]', 90, NULL);

-- resources
INSERT INTO resources (slug, kind, title, summary, emoji, country, city, category, sections, steps, documents, links, last_verified) VALUES
  ('rennes-city-guide', 'city_guide', 'Rennes — the student city guide', 'Neighbourhoods, transport, libraries, cheap eats and things to do in Brittany''s capital, one of France''s most student-friendly cities.', '🏰', 'France', 'Rennes', 'city', '[
  {
    "title": "Neighbourhoods",
    "emoji": "🏘️",
    "body": "Where students live.",
    "items": [
      "Centre / Sainte-Anne — half-timbered houses, bars, everything walkable.",
      "Villejean — next to Rennes 2 and the hospital, lots of student flats, metro line a.",
      "Beaulieu — campus of Université de Rennes and INSA, metro line b.",
      "Thabor / Saint-Hélier — quieter, close to the Thabor park.",
      "Bruz / Ker Lann — the ENSAI campus, 15 minutes by train or bus from the centre."
    ]
  },
  {
    "title": "Getting around",
    "emoji": "🚇",
    "body": "Public transport is run by the STAR network.",
    "items": [
      "Two automatic metro lines (a and b) cross the city.",
      "Buses cover the suburbs, including the Ker Lann campus.",
      "Self-service and long-term rental bikes are available.",
      "One card for everything: the KorriGo card, with reduced fares for young people."
    ]
  },
  {
    "title": "Libraries & study spots",
    "emoji": "📚",
    "body": "",
    "items": [
      "Les Champs Libres — huge public library near the train station.",
      "University libraries on each campus (Beaulieu, Villejean, centre).",
      "Plenty of cafés around Sainte-Anne and the Lices."
    ]
  },
  {
    "title": "Eat on a budget",
    "emoji": "🥞",
    "body": "",
    "items": [
      "Crous university restaurants: a full meal at a student price.",
      "Galette-saucisse at the Saturday market — a Rennes classic.",
      "Crêperies everywhere: try a galette complète."
    ]
  },
  {
    "title": "Things to do",
    "emoji": "🎶",
    "body": "",
    "items": [
      "Marché des Lices — one of the biggest markets in France, every Saturday morning.",
      "Parc du Thabor — gardens in the city centre.",
      "Les Trans Musicales — music festival every December.",
      "The coast (Saint-Malo, Dinard) is about an hour away by train."
    ]
  },
  {
    "title": "Student services",
    "emoji": "🤝",
    "body": "",
    "items": [
      "Crous Rennes-Bretagne: housing, meals, grants, social support.",
      "Each university has an international welcome desk for newcomers.",
      "Student health services on campus for check-ups and support."
    ]
  }
]', '[]', '[]', '[
  {
    "label": "STAR — Rennes public transport",
    "url": "https://www.star.fr"
  },
  {
    "label": "Rennes tourism office",
    "url": "https://www.tourisme-rennes.com"
  },
  {
    "label": "Les Champs Libres",
    "url": "https://www.leschampslibres.fr"
  },
  {
    "label": "Crous Rennes-Bretagne",
    "url": "https://www.crous-rennes.fr"
  }
]', NULL),
  ('paris-city-guide', 'city_guide', 'Paris — survival guide for students', 'A short starter guide: housing is the hard part, transport is the easy part.', '🗼', 'France', 'Paris', 'city', '[
  {
    "title": "Housing",
    "emoji": "🏠",
    "body": "",
    "items": [
      "Start very early and apply to Crous residences.",
      "Look at the inner suburbs along metro and RER lines."
    ]
  },
  {
    "title": "Getting around",
    "emoji": "🚇",
    "body": "",
    "items": [
      "Metro, RER, buses and trams on one pass; young people get reduced subscriptions."
    ]
  }
]', '[]', '[]', '[
  {
    "label": "Crous — find student housing",
    "url": "https://trouverunlogement.lescrous.fr"
  }
]', NULL),
  ('visa-vls-ts', 'admin_guide', 'Student visa (VLS-TS): apply, then validate', 'Non-EU students staying more than 3 months need a long-stay visa equivalent to a residence permit (VLS-TS), which must be validated online after arrival.', '🛂', 'France', NULL, 'administration', '[]', '[
  "Check whether your country uses the Campus France ''Études en France'' procedure.",
  "Create your visa application on the official France-Visas website.",
  "Book and attend your appointment at the consulate or visa centre.",
  "Travel to France with your visa.",
  "Validate your VLS-TS online within three months of arrival (a fee applies).",
  "Before it expires, apply for a residence permit renewal online."
]', '[
  "Passport",
  "Admission or enrolment certificate",
  "Proof of resources",
  "Proof of accommodation (often requested)",
  "Passport photos"
]', '[
  {
    "label": "France-Visas (official)",
    "url": "https://france-visas.gouv.fr"
  },
  {
    "label": "Online services for foreigners in France (ANEF)",
    "url": "https://administration-etrangers-en-france.interieur.gouv.fr"
  },
  {
    "label": "Campus France",
    "url": "https://www.campusfrance.org"
  }
]', NULL),
  ('caf-housing-aid', 'admin_guide', 'Housing aid from the CAF', 'Most students who rent — French or international — can receive a monthly housing allowance.', '💶', 'France', NULL, 'administration', '[]', '[
  "Sign your lease and get a certificate of residence from your landlord or residence.",
  "Use the simulator on caf.fr to estimate your aid.",
  "Create your account and apply online.",
  "Upload the requested documents.",
  "Declare any change of situation (move, income, flatmates)."
]', '[
  "Lease",
  "French bank details (RIB)",
  "Identity document and residence permit or visa",
  "Other documents depending on your situation (check caf.fr)"
]', '[
  {
    "label": "CAF — official website",
    "url": "https://www.caf.fr"
  }
]', NULL),
  ('health-insurance', 'admin_guide', 'French health insurance for international students', 'International students register with the French Assurance Maladie through a dedicated website.', '🩺', 'France', NULL, 'administration', '[]', '[
  "Enrol in your school first.",
  "Register on the dedicated website for international students.",
  "Upload your documents and wait for your social security number.",
  "Declare a GP (médecin traitant) to get better reimbursements.",
  "Consider a complementary insurance (mutuelle) or the free Complémentaire santé solidaire if eligible."
]', '[
  "Passport",
  "Visa or residence permit",
  "Enrolment certificate",
  "Birth certificate (sometimes)",
  "French bank details (RIB)"
]', '[
  {
    "label": "Ameli — international students",
    "url": "https://etudiant-etranger.ameli.fr"
  },
  {
    "label": "Ameli — Assurance Maladie",
    "url": "https://www.ameli.fr"
  }
]', NULL),
  ('bank-account', 'admin_guide', 'Opening a French bank account', 'A French IBAN makes everything easier: rent, CAF, phone plan, salary.', '🏦', 'France', NULL, 'administration', '[]', '[
  "Compare student offers (traditional and online banks).",
  "Book an appointment or apply online.",
  "Bring your documents and get your RIB (bank details).",
  "If every bank refuses, the ''droit au compte'' procedure through the Banque de France guarantees you an account."
]', '[
  "Passport or ID",
  "Proof of address",
  "Enrolment certificate"
]', '[
  {
    "label": "Banque de France — right to a bank account",
    "url": "https://www.banque-france.fr"
  }
]', NULL),
  ('university-registration', 'admin_guide', 'University registration & CVEC', 'Enrolment happens on your school''s portal, after paying the CVEC student life contribution.', '🎓', 'France', NULL, 'administration', '[]', '[
  "Pay the CVEC online and download the certificate.",
  "Complete the administrative enrolment on your school''s portal.",
  "Pay tuition fees if any.",
  "Download your enrolment certificate and student card."
]', '[
  "CVEC certificate",
  "Identity document",
  "Diplomas and transcripts",
  "Photo"
]', '[
  {
    "label": "CVEC — official website",
    "url": "https://cvec.etudiant.gouv.fr"
  },
  {
    "label": "Student services portal",
    "url": "https://www.messervices.etudiant.gouv.fr"
  }
]', NULL),
  ('guarantor-visale', 'housing', 'No guarantor? Visale', 'Visale is a free state-backed guarantee that many landlords accept for students under 30.', '🛡️', 'France', NULL, 'housing', '[]', '[
  "Check your eligibility on visale.fr.",
  "Apply online and get your visa certificate.",
  "Give it to your landlord with your rental file."
]', '[]', '[
  {
    "label": "Visale — official website",
    "url": "https://www.visale.fr"
  }
]', NULL),
  ('dossier-locatif', 'housing', 'Build your rental file (dossier locatif)', 'Landlords decide fast: have a complete, verified file ready before you visit.', '🗂️', 'France', NULL, 'housing', '[]', '[
  "Gather your documents in PDF.",
  "Create a verified file on DossierFacile (official, free).",
  "Share one link with every landlord."
]', '[
  "ID",
  "Enrolment certificate",
  "Guarantor documents or Visale certificate",
  "Proof of resources (grant, scholarship, parents'' support)"
]', '[
  {
    "label": "DossierFacile (official)",
    "url": "https://www.dossierfacile.logement.gouv.fr"
  }
]', NULL),
  ('housing-platforms', 'housing', 'Where to look for student housing', 'We don''t list flats ourselves: here are reliable places to look.', '🔑', 'France', NULL, 'housing', '[
  {
    "title": "Platforms",
    "emoji": "🔎",
    "body": "",
    "items": [
      "Crous residences — cheapest option, apply early.",
      "Private student residences — more expensive, often furnished.",
      "Flatshares (colocation) — popular in Rennes, especially in Villejean and the centre.",
      "Local housing information agency (ADIL) — free legal advice on leases."
    ]
  }
]', '[]', '[]', '[
  {
    "label": "Crous — find student housing",
    "url": "https://trouverunlogement.lescrous.fr"
  },
  {
    "label": "ADIL 35 — housing advice in Ille-et-Vilaine",
    "url": "https://www.adil35.org"
  },
  {
    "label": "Visale guarantee",
    "url": "https://www.visale.fr"
  }
]', NULL),
  ('rennes-housing-tips', 'housing', 'Finding a place in Rennes: tips from students', 'What students who already went through it wish they had known.', '🏡', 'France', 'Rennes', 'housing', '[
  {
    "title": "Students'' tips",
    "emoji": "💡",
    "body": "",
    "items": [
      "The busiest period is June to September: if you arrive in January, there is less competition.",
      "Stay near a metro station: lines a and b connect most campuses.",
      "For ENSAI, living near Rennes train station makes the trip to Ker Lann easy.",
      "Never pay anything before visiting (or a video call) and signing a lease.",
      "Ask on the forum: someone has probably lived in that street."
    ]
  }
]', '[]', '[]', '[
  {
    "label": "Crous — find student housing",
    "url": "https://trouverunlogement.lescrous.fr"
  }
]', NULL),
  ('internship-guide', 'admin_guide', 'Internships in France: the essentials', 'How internships work in France, from the internship agreement to the stipend.', '💼', 'France', NULL, 'internship', '[]', '[
  "Talk to your school''s career centre early.",
  "Prepare a one-page CV and a short cover letter.",
  "Apply via job boards, career fairs and spontaneous applications.",
  "Sign the tripartite internship agreement (convention de stage) before starting.",
  "Internships over two months are paid a minimum stipend."
]', '[]', '[
  {
    "label": "Service-Public — official information",
    "url": "https://www.service-public.fr"
  }
]', NULL);
