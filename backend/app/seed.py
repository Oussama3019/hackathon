"""Demo data — a fictional student community in Rennes.

All students, companies, questions and messages are FICTIONAL.
Schools are real institutions used as catalog entries (descriptions and programme
names are simplified for the demo, coordinates are approximate).
Administrative guides summarise public procedures: `last_verified` is left empty
on purpose — the team must check each official link before the demo and set a date.

Run manually (wipes and recreates the database):
    cd backend
    .venv/Scripts/python -m app.seed
"""
from datetime import timedelta

from sqlalchemy.orm import Session

from .database import Base, SessionLocal, engine
from .models import (
    Answer,
    Company,
    Connection,
    EducationRecord,
    Experience,
    Message,
    Profile,
    ProfileTag,
    Programme,
    Question,
    Resource,
    School,
    Submission,
    SubmissionSource,
    Tag,
    TaskTemplate,
    Vote,
    now,
)
from .routers.auth import DEMO_PASSWORD
from .security import hash_password
from .services.checklist import generate_tasks

# --------------------------------------------------------------------------- tags
NEED_TAGS = {
    "housing": "Housing",
    "administration": "Paperwork",
    "orientation": "Orientation",
    "internship": "Internship",
    "student_life": "Student life",
}
SKILL_TAGS = {
    "mathematics": "Mathematics", "statistics": "Statistics", "python": "Python",
    "machine-learning": "Machine Learning", "ai": "AI", "data-viz": "Data viz", "sql": "SQL",
    "economics": "Economics", "marketing": "Marketing", "finance": "Finance",
    "politics": "Politics", "psychology": "Psychology", "robotics": "Robotics",
    "music": "Music", "photography": "Photography", "sport": "Sport", "cooking": "Cooking",
    "languages": "Languages",
}

# --------------------------------------------------------------------------- schools
SCHOOLS = [
    dict(key="ensai", name="ENSAI — École nationale de la statistique et de l'analyse de l'information",
         short_name="ENSAI", city="Rennes", country="France", lat=48.0507, lng=-1.7425,
         website="https://ensai.fr", school_type="engineering_school", emoji="📊",
         fields=["Statistics", "Data Science", "Economics"],
         description="Engineering school specialised in statistics, data science and economics. "
                     "Campus de Ker Lann in Bruz, about 15 minutes south of Rennes by train or bus.",
         programmes=[("Engineering degree — Statistics & Data Science", "Engineering", "Data Science"),
                     ("Master — Statistics for Smart Data", "Master", "Statistics")]),
    dict(key="ur", name="Université de Rennes", short_name="Univ. Rennes", city="Rennes", country="France",
         lat=48.1167, lng=-1.6386, website="https://www.univ-rennes.fr", school_type="university", emoji="🎓",
         fields=["Mathematics", "Computer Science", "Economics", "Law", "Biology"],
         description="Large multidisciplinary public university. The Beaulieu campus hosts sciences "
                     "and engineering; law and economics are in the city centre.",
         programmes=[("Licence — Mathematics", "Bachelor", "Mathematics"),
                     ("Licence — Computer Science", "Bachelor", "Computer Science"),
                     ("Master — Data Science & Machine Learning", "Master", "Data Science"),
                     ("Master — Applied Economics", "Master", "Economics")]),
    dict(key="r2", name="Université Rennes 2", short_name="Rennes 2", city="Rennes", country="France",
         lat=48.1186, lng=-1.7029, website="https://www.univ-rennes2.fr", school_type="university", emoji="🎨",
         fields=["Psychology", "Arts", "Languages", "Humanities", "Sport sciences"],
         description="University for arts, humanities, languages and social sciences, on the Villejean campus "
                     "(metro line a).",
         programmes=[("Licence — Psychology", "Bachelor", "Psychology"),
                     ("Master — Digital Humanities", "Master", "Humanities")]),
    dict(key="insa", name="INSA Rennes", short_name="INSA Rennes", city="Rennes", country="France",
         lat=48.1225, lng=-1.6260, website="https://www.insa-rennes.fr", school_type="engineering_school",
         emoji="⚙️", fields=["Computer Science", "Electronics", "Civil Engineering", "Mathematics"],
         description="Public engineering school on the Beaulieu campus, with a five-year integrated programme.",
         programmes=[("Engineering — Computer Science", "Engineering", "Computer Science"),
                     ("Engineering — Applied Mathematics", "Engineering", "Mathematics")]),
    dict(key="scpo", name="Sciences Po Rennes", short_name="Sciences Po Rennes", city="Rennes", country="France",
         lat=48.1145, lng=-1.6625, website="https://www.sciencespo-rennes.fr", school_type="grande_ecole",
         emoji="🏛️", fields=["Political Science", "Public Policy", "International Relations"],
         description="Institute of political studies near the Thabor park.",
         programmes=[("Diploma — Political Science & Public Policy", "Master", "Political Science")]),
    dict(key="rsb", name="Rennes School of Business", short_name="RSB", city="Rennes", country="France",
         lat=48.1170, lng=-1.6910, website="https://www.rennes-sb.com", school_type="business_school", emoji="💼",
         fields=["Business", "Marketing", "Finance"],
         description="International business school with a very international student body.",
         programmes=[("Bachelor — International Business", "Bachelor", "Business"),
                     ("MSc — International Marketing", "Master", "Marketing")]),
    dict(key="udem", name="Université de Montréal", short_name="UdeM", city="Montréal", country="Canada",
         lat=45.5048, lng=-73.6132, website="https://www.umontreal.ca", school_type="university", emoji="🍁",
         fields=["Mathematics", "Medicine", "Arts"], description="French-speaking university in Montréal.",
         programmes=[("BSc — Mathematics", "Bachelor", "Mathematics")]),
    dict(key="laval", name="Université Laval", short_name="Laval", city="Québec", country="Canada",
         lat=46.7817, lng=-71.2747, website="https://www.ulaval.ca", school_type="university", emoji="❄️",
         fields=["Political Science", "Law"], description="French-speaking university in Québec City.",
         programmes=[("Bachelor — Political Science", "Bachelor", "Political Science")]),
    dict(key="ucm", name="Universidad Complutense de Madrid", short_name="UCM", city="Madrid", country="Spain",
         lat=40.4486, lng=-3.7280, website="https://www.ucm.es", school_type="university", emoji="🌞",
         fields=["Computer Science", "Medicine", "Law"], description="Large public university in Madrid.",
         programmes=[("Grado — Computer Engineering", "Bachelor", "Computer Science")]),
    dict(key="um5", name="Université Mohammed V de Rabat", short_name="UM5", city="Rabat", country="Morocco",
         lat=33.9986, lng=-6.8530, website="https://www.um5.ac.ma", school_type="university", emoji="🌴",
         fields=["Economics", "Law", "Sciences"], description="Public university in Rabat.",
         programmes=[("Licence — Economics", "Bachelor", "Economics")]),
    dict(key="ug", name="University of Ghana", short_name="UG", city="Accra", country="Ghana",
         lat=5.6506, lng=-0.1962, website="https://www.ug.edu.gh", school_type="university", emoji="🌍",
         fields=["Business", "Sciences"], description="Public university in Accra.",
         programmes=[("BSc — Business Administration", "Bachelor", "Business")]),
]

COMPANIES = [
    dict(key="ouest", name="Ouest Analytics", city="Rennes", country="France", sector="Data consulting",
         website="https://ouest-analytics.example",
         description="Fictional data consulting studio used for the demo."),
    dict(key="breizh", name="Breizh Mobility Lab", city="Rennes", country="France", sector="Mobility startup",
         website="https://breizh-mobility.example", description="Fictional mobility startup used for the demo."),
    dict(key="cidre", name="Cidre & Code", city="Rennes", country="France", sector="Software studio",
         website="https://cidre-code.example", description="Fictional software studio used for the demo."),
    dict(key="seine", name="Seine Data", city="Paris", country="France", sector="Analytics",
         website="https://seine-data.example", description="Fictional analytics company used for the demo."),
]

# --------------------------------------------------------------------------- people
PEOPLE = [
    dict(key="alex", email="alex@demo.student", full_name="Alex Martin", avatar_emoji="🦊", avatar_color="sun",
         headline="Incoming ENSAI student · moving to Rennes in January",
         bio="Maths grad from Montréal, landing in Rennes in January for the ENSAI engineering programme. "
             "Into statistics, Python and anything machine learning. Happy to help with maths homework!",
         origin_country="Canada", city_current="Montréal", city_destination="Rennes", languages=["French", "English"],
         is_international=True, needs_visa=True, study_year="1st year (incoming)",
         housing_status="looking", arrival_stage="before_arrival", internship_status="not_looking",
         education=[("udem", "BSc — Mathematics", "PAST", 2023, 2026),
                    ("ensai", "Engineering degree — Statistics & Data Science", "CURRENT", 2027, 2029),
                    ("ur", "Master — Data Science & Machine Learning", "TARGET", 2029, 2031)],
         tags={"INTERESTED_IN": ["statistics", "python", "machine-learning", "ai"],
               "CAN_HELP": ["mathematics", "python"],
               "SEEKING": ["housing", "administration", "student_life"]}),
    dict(key="sarah", email="sarah@demo.student", full_name="Sarah Le Goff", avatar_emoji="🐙", avatar_color="mint",
         headline="2nd-year ENSAI · data & good galettes",
         bio="Born in Brest, living in Rennes for 4 years. Found my flat in Villejean after three weeks of "
             "searching — happy to share every trick. I also run the ENSAI board games club.",
         origin_country="France", city_current="Rennes", languages=["French", "English", "Breton (a bit)"],
         study_year="2nd year", housing_status="found",
         education=[("ur", "Licence — Mathematics", "PAST", 2021, 2024),
                    ("ensai", "Engineering degree — Statistics & Data Science", "CURRENT", 2024, 2027)],
         tags={"CAN_HELP": ["housing", "student_life", "statistics"],
               "INTERESTED_IN": ["machine-learning", "python", "data-viz"]}),
    dict(key="yasmine", email="yasmine@demo.student", full_name="Yasmine Benali", avatar_emoji="🌵",
         avatar_color="tomato", headline="Master's student at Université de Rennes · paperwork pro",
         bio="Arrived from Rabat three years ago. Visa, titre de séjour, CAF, bank… I did it all (twice). "
             "Ask me anything about French paperwork.",
         origin_country="Morocco", city_current="Rennes", languages=["Arabic", "French", "English"],
         is_international=True, needs_visa=True, study_year="Master 2", housing_status="found",
         education=[("um5", "Licence — Economics", "PAST", 2020, 2023),
                    ("ur", "Master — Applied Economics", "CURRENT", 2024, 2026)],
         tags={"CAN_HELP": ["administration", "housing", "economics"],
               "INTERESTED_IN": ["statistics", "cooking"]}),
    dict(key="lina", email="lina@demo.student", full_name="Lina Tremblay", avatar_emoji="🐻", avatar_color="sky",
         headline="Sciences Po Rennes · from Québec",
         bio="Québécoise in Bretagne since 2024. I went through the whole Canada → France student visa "
             "process and I'm happy to walk you through it.",
         origin_country="Canada", city_current="Rennes", languages=["French", "English"], is_international=True,
         needs_visa=True, study_year="3rd year", housing_status="found",
         education=[("laval", "Bachelor — Political Science", "PAST", 2021, 2024),
                    ("scpo", "Diploma — Political Science & Public Policy", "CURRENT", 2024, 2026)],
         tags={"CAN_HELP": ["administration", "student_life"], "INTERESTED_IN": ["politics", "languages", "music"]}),
    dict(key="mateo", email="mateo@demo.student", full_name="Mateo García", avatar_emoji="🐢", avatar_color="lilac",
         headline="Erasmus at INSA Rennes · looking for a summer internship",
         bio="Computer engineering student from Madrid, here for an Erasmus year. Looking for a data or "
             "robotics internship next summer. I organise the Thursday football games!",
         origin_country="Spain", city_current="Rennes", languages=["Spanish", "English", "French"],
         is_international=True, needs_visa=False, study_year="4th year (Erasmus)",
         housing_status="found", arrival_stage="just_arrived", internship_status="looking",
         education=[("ucm", "Grado — Computer Engineering", "PAST", 2022, 2025),
                    ("insa", "Engineering — Computer Science (Erasmus)", "CURRENT", 2026, 2027)],
         tags={"CAN_HELP": ["student_life", "python"], "SEEKING": ["internship"],
               "INTERESTED_IN": ["machine-learning", "robotics", "sport"]}),
    dict(key="chloe", email="chloe@demo.student", full_name="Chloé Rousseau", avatar_emoji="🦉", avatar_color="pink",
         headline="3rd-year ENSAI · ex-intern at Ouest Analytics",
         bio="Two internships in Rennes start-ups. I review CVs for fun (really).",
         origin_country="France", city_current="Rennes", languages=["French", "English", "German"],
         study_year="3rd year", housing_status="found", internship_status="found",
         education=[("ensai", "Engineering degree — Statistics & Data Science", "CURRENT", 2023, 2026)],
         experiences=[("ouest", "Data Science intern", 2025, "Data science",
                       "Built churn models and dashboards for regional clients."),
                      ("breizh", "Statistics assistant", 2024, "Statistics",
                       "Analysed bike-sharing usage data.")],
         tags={"CAN_HELP": ["internship", "statistics", "python"],
               "INTERESTED_IN": ["machine-learning", "ai", "data-viz"]}),
    dict(key="kwame", email="kwame@demo.student", full_name="Kwame Mensah", avatar_emoji="🦁", avatar_color="sun",
         headline="MSc at Rennes School of Business · Accra → Rennes",
         bio="Marketing nerd and weekend chef. Got my internship through the RSB career fair.",
         origin_country="Ghana", city_current="Rennes", languages=["English", "Twi", "French"], is_international=True,
         needs_visa=True, study_year="MSc 2", housing_status="found", internship_status="found",
         education=[("ug", "BSc — Business Administration", "PAST", 2019, 2023),
                    ("rsb", "MSc — International Marketing", "CURRENT", 2025, 2027)],
         experiences=[("cidre", "Marketing analyst intern", 2026, "Marketing",
                       "Growth experiments and A/B tests for a SaaS product.")],
         tags={"CAN_HELP": ["internship", "administration"], "INTERESTED_IN": ["marketing", "finance", "cooking"]}),
    dict(key="hugo", email="hugo@demo.student", full_name="Hugo Lefebvre", avatar_emoji="🐧", avatar_color="mint",
         headline="Master's in Data Science & ML at Université de Rennes",
         bio="Switched from computer science to ML. I can tell you what the master is really like.",
         origin_country="France", city_current="Rennes", languages=["French", "English"], study_year="Master 1",
         housing_status="found",
         education=[("ur", "Licence — Computer Science", "PAST", 2022, 2025),
                    ("ur", "Master — Data Science & Machine Learning", "CURRENT", 2025, 2027)],
         tags={"CAN_HELP": ["orientation", "machine-learning", "python"], "INTERESTED_IN": ["ai", "statistics"]}),
    dict(key="ines", email="ines@demo.student", full_name="Inès Moreau", avatar_emoji="🐝", avatar_color="tomato",
         headline="Rennes 2 · psychology & podcasts",
         bio="I host a small student podcast about life in Rennes. Ask me about the best cafés to study.",
         origin_country="France", city_current="Rennes", languages=["French", "English"], study_year="Licence 3",
         housing_status="found",
         education=[("r2", "Licence — Psychology", "CURRENT", 2024, 2027)],
         tags={"CAN_HELP": ["student_life", "housing"], "INTERESTED_IN": ["psychology", "music", "photography"]}),
    dict(key="theo", email="theo@demo.student", full_name="Théo Garnier", avatar_emoji="🐳", avatar_color="sky",
         headline="ENSAI alumnus · data analyst in Paris",
         bio="Graduated from ENSAI in 2024, now in Paris. Happy to talk careers and internships.",
         origin_country="France", city_current="Paris", languages=["French", "English"], study_year="Alumnus",
         housing_status="found",
         education=[("ensai", "Engineering degree — Statistics & Data Science", "PAST", 2021, 2024)],
         experiences=[("seine", "Data analyst intern", 2023, "Data science", "Forecasting for retail clients.")],
         tags={"CAN_HELP": ["housing", "internship", "orientation"], "INTERESTED_IN": ["statistics", "sql"]}),
    dict(key="camille", email="camille@demo.student", full_name="Camille Robert", avatar_emoji="🛡️",
         avatar_color="lilac", role="admin", headline="Community moderator",
         bio="I review the schools and companies proposed by the community.", origin_country="France",
         city_current="Rennes", languages=["French", "English"], education=[], tags={}),
]

# --------------------------------------------------------------------------- roadmap rules
TASKS = [
    dict(key="confirm_admission", title="Confirm your admission & enrol", category="Academic", order=10, due=14,
         need="orientation", resources=["university-registration"],
         conditions={"has_current_school": [True], "arrival_stage": ["before_arrival"]},
         description="Accept your offer, then complete the administrative enrolment on your school's portal. "
                     "Keep the enrolment certificate: you will need it for the visa, the bank and the CAF."),
    dict(key="pay_cvec", title="Pay the CVEC student contribution", category="Administration", order=12, due=21,
         need="administration", resources=["university-registration"],
         conditions={"has_current_school": [True], "arrival_stage": ["before_arrival", "just_arrived"]},
         description="The CVEC is paid once a year before enrolment. Your school will ask for the certificate."),
    dict(key="visa_documents", title="Prepare your student visa application", category="Administration", order=15,
         due=21, need="administration", resources=["visa-vls-ts"],
         conditions={"needs_visa": [True], "arrival_stage": ["before_arrival"]},
         description="Gather your documents and book your appointment. Start early: appointments can take weeks."),
    dict(key="validate_visa", title="Validate your long-stay visa online", category="Administration", order=15,
         due=60, need="administration", resources=["visa-vls-ts"],
         conditions={"needs_visa": [True], "arrival_stage": ["just_arrived"]},
         description="A VLS-TS must be validated online within three months of arriving in France."),
    dict(key="find_accommodation", title="Find accommodation", category="Housing", order=20, due=30,
         need="housing", resources=["rennes-housing-tips", "housing-platforms", "dossier-locatif", "guarantor-visale"],
         conditions={"housing_status": ["looking"]},
         description="Build your rental file, find a guarantor and start visiting. Students who already "
                     "found a place in your city can help a lot."),
    dict(key="health_insurance", title="Register for French health insurance", category="Healthcare", order=30,
         need="administration", resources=["health-insurance"],
         conditions={"is_international": [True], "arrival_stage": ["before_arrival", "just_arrived"]},
         description="International students register with the French Assurance Maladie on a dedicated website."),
    dict(key="bank_account", title="Open a French bank account", category="Money", order=40,
         need="administration", resources=["bank-account"],
         conditions={"is_international": [True], "arrival_stage": ["before_arrival", "just_arrived"]},
         description="You need a French IBAN for rent, the CAF and your phone plan."),
    dict(key="apply_caf", title="Apply for housing aid (CAF)", category="Money", order=50,
         need="administration", resources=["caf-housing-aid"],
         conditions={"housing_status": ["looking", "found"], "arrival_stage": ["before_arrival", "just_arrived"]},
         description="Once you have a lease, you can apply for the housing allowance online."),
    dict(key="transport_card", title="Get your public transport card", category="City", order=60,
         need="student_life", resources=["rennes-city-guide"],
         conditions={"city": ["Rennes"], "arrival_stage": ["before_arrival", "just_arrived"]},
         description="Metro, buses and bikes run on the same card. Under-26 subscriptions are much cheaper."),
    dict(key="student_associations", title="Discover student associations", category="Integration", order=70,
         need="student_life", resources=["rennes-city-guide"],
         conditions={"arrival_stage": ["before_arrival", "just_arrived"]},
         description="Associations are the fastest way to make friends. Most of them recruit in the first weeks."),
    dict(key="internship_cv", title="Polish your CV for French recruiters", category="Career", order=80, due=14,
         need="internship", resources=["internship-guide"], conditions={"internship_status": ["looking"]},
         description="One page, a short summary, your skills up front. Ask a student who already did an internship to review it."),
    dict(key="internship_apply", title="Apply to 5 internship offers", category="Career", order=85, due=45,
         need="internship", resources=["internship-guide"], conditions={"internship_status": ["looking"]},
         description="Mix job boards, your school's career centre and spontaneous applications."),
    dict(key="explore_target", title="Talk to a student from your target school", category="Orientation", order=90,
         need="orientation", resources=[], conditions={"has_target_school": [True]},
         description="Nothing beats a coffee with someone already in the programme you are aiming for."),
]

# --------------------------------------------------------------------------- resources
RESOURCES = [
    dict(slug="rennes-city-guide", kind="city_guide", city="Rennes", category="city", emoji="🏰",
         title="Rennes — the student city guide",
         summary="Neighbourhoods, transport, libraries, cheap eats and things to do in Brittany's capital, "
                 "one of France's most student-friendly cities.",
         sections=[
             dict(title="Neighbourhoods", emoji="🏘️", body="Where students live.", items=[
                 "Centre / Sainte-Anne — half-timbered houses, bars, everything walkable.",
                 "Villejean — next to Rennes 2 and the hospital, lots of student flats, metro line a.",
                 "Beaulieu — campus of Université de Rennes and INSA, metro line b.",
                 "Thabor / Saint-Hélier — quieter, close to the Thabor park.",
                 "Bruz / Ker Lann — the ENSAI campus, 15 minutes by train or bus from the centre."]),
             dict(title="Getting around", emoji="🚇", body="Public transport is run by the STAR network.", items=[
                 "Two automatic metro lines (a and b) cross the city.",
                 "Buses cover the suburbs, including the Ker Lann campus.",
                 "Self-service and long-term rental bikes are available.",
                 "One card for everything: the KorriGo card, with reduced fares for young people."]),
             dict(title="Libraries & study spots", emoji="📚", body="", items=[
                 "Les Champs Libres — huge public library near the train station.",
                 "University libraries on each campus (Beaulieu, Villejean, centre).",
                 "Plenty of cafés around Sainte-Anne and the Lices."]),
             dict(title="Eat on a budget", emoji="🥞", body="", items=[
                 "Crous university restaurants: a full meal at a student price.",
                 "Galette-saucisse at the Saturday market — a Rennes classic.",
                 "Crêperies everywhere: try a galette complète."]),
             dict(title="Things to do", emoji="🎶", body="", items=[
                 "Marché des Lices — one of the biggest markets in France, every Saturday morning.",
                 "Parc du Thabor — gardens in the city centre.",
                 "Les Trans Musicales — music festival every December.",
                 "The coast (Saint-Malo, Dinard) is about an hour away by train."]),
             dict(title="Student services", emoji="🤝", body="", items=[
                 "Crous Rennes-Bretagne: housing, meals, grants, social support.",
                 "Each university has an international welcome desk for newcomers.",
                 "Student health services on campus for check-ups and support."]),
         ],
         links=[dict(label="STAR — Rennes public transport", url="https://www.star.fr"),
                dict(label="Rennes tourism office", url="https://www.tourisme-rennes.com"),
                dict(label="Les Champs Libres", url="https://www.leschampslibres.fr"),
                dict(label="Crous Rennes-Bretagne", url="https://www.crous-rennes.fr")]),
    dict(slug="paris-city-guide", kind="city_guide", city="Paris", category="city", emoji="🗼",
         title="Paris — survival guide for students",
         summary="A short starter guide: housing is the hard part, transport is the easy part.",
         sections=[
             dict(title="Housing", emoji="🏠", body="", items=[
                 "Start very early and apply to Crous residences.",
                 "Look at the inner suburbs along metro and RER lines."]),
             dict(title="Getting around", emoji="🚇", body="", items=[
                 "Metro, RER, buses and trams on one pass; young people get reduced subscriptions."])],
         links=[dict(label="Crous — find student housing", url="https://trouverunlogement.lescrous.fr")]),
    dict(slug="visa-vls-ts", kind="admin_guide", category="administration", emoji="🛂",
         title="Student visa (VLS-TS): apply, then validate",
         summary="Non-EU students staying more than 3 months need a long-stay visa equivalent to a residence "
                 "permit (VLS-TS), which must be validated online after arrival.",
         steps=["Check whether your country uses the Campus France 'Études en France' procedure.",
                "Create your visa application on the official France-Visas website.",
                "Book and attend your appointment at the consulate or visa centre.",
                "Travel to France with your visa.",
                "Validate your VLS-TS online within three months of arrival (a fee applies).",
                "Before it expires, apply for a residence permit renewal online."],
         documents=["Passport", "Admission or enrolment certificate", "Proof of resources",
                    "Proof of accommodation (often requested)", "Passport photos"],
         links=[dict(label="France-Visas (official)", url="https://france-visas.gouv.fr"),
                dict(label="Online services for foreigners in France (ANEF)",
                     url="https://administration-etrangers-en-france.interieur.gouv.fr"),
                dict(label="Campus France", url="https://www.campusfrance.org")]),
    dict(slug="caf-housing-aid", kind="admin_guide", category="administration", emoji="💶",
         title="Housing aid from the CAF",
         summary="Most students who rent — French or international — can receive a monthly housing allowance.",
         steps=["Sign your lease and get a certificate of residence from your landlord or residence.",
                "Use the simulator on caf.fr to estimate your aid.",
                "Create your account and apply online.",
                "Upload the requested documents.",
                "Declare any change of situation (move, income, flatmates)."],
         documents=["Lease", "French bank details (RIB)", "Identity document and residence permit or visa",
                    "Other documents depending on your situation (check caf.fr)"],
         links=[dict(label="CAF — official website", url="https://www.caf.fr")]),
    dict(slug="health-insurance", kind="admin_guide", category="administration", emoji="🩺",
         title="French health insurance for international students",
         summary="International students register with the French Assurance Maladie through a dedicated website.",
         steps=["Enrol in your school first.",
                "Register on the dedicated website for international students.",
                "Upload your documents and wait for your social security number.",
                "Declare a GP (médecin traitant) to get better reimbursements.",
                "Consider a complementary insurance (mutuelle) or the free Complémentaire santé solidaire if eligible."],
         documents=["Passport", "Visa or residence permit", "Enrolment certificate", "Birth certificate (sometimes)",
                    "French bank details (RIB)"],
         links=[dict(label="Ameli — international students", url="https://etudiant-etranger.ameli.fr"),
                dict(label="Ameli — Assurance Maladie", url="https://www.ameli.fr")]),
    dict(slug="bank-account", kind="admin_guide", category="administration", emoji="🏦",
         title="Opening a French bank account",
         summary="A French IBAN makes everything easier: rent, CAF, phone plan, salary.",
         steps=["Compare student offers (traditional and online banks).",
                "Book an appointment or apply online.",
                "Bring your documents and get your RIB (bank details).",
                "If every bank refuses, the 'droit au compte' procedure through the Banque de France guarantees you an account."],
         documents=["Passport or ID", "Proof of address", "Enrolment certificate"],
         links=[dict(label="Banque de France — right to a bank account", url="https://www.banque-france.fr")]),
    dict(slug="university-registration", kind="admin_guide", category="administration", emoji="🎓",
         title="University registration & CVEC",
         summary="Enrolment happens on your school's portal, after paying the CVEC student life contribution.",
         steps=["Pay the CVEC online and download the certificate.",
                "Complete the administrative enrolment on your school's portal.",
                "Pay tuition fees if any.",
                "Download your enrolment certificate and student card."],
         documents=["CVEC certificate", "Identity document", "Diplomas and transcripts", "Photo"],
         links=[dict(label="CVEC — official website", url="https://cvec.etudiant.gouv.fr"),
                dict(label="Student services portal", url="https://www.messervices.etudiant.gouv.fr")]),
    dict(slug="guarantor-visale", kind="housing", category="housing", emoji="🛡️",
         title="No guarantor? Visale",
         summary="Visale is a free state-backed guarantee that many landlords accept for students under 30.",
         steps=["Check your eligibility on visale.fr.", "Apply online and get your visa certificate.",
                "Give it to your landlord with your rental file."],
         links=[dict(label="Visale — official website", url="https://www.visale.fr")]),
    dict(slug="dossier-locatif", kind="housing", category="housing", emoji="🗂️",
         title="Build your rental file (dossier locatif)",
         summary="Landlords decide fast: have a complete, verified file ready before you visit.",
         steps=["Gather your documents in PDF.", "Create a verified file on DossierFacile (official, free).",
                "Share one link with every landlord."],
         documents=["ID", "Enrolment certificate", "Guarantor documents or Visale certificate",
                    "Proof of resources (grant, scholarship, parents' support)"],
         links=[dict(label="DossierFacile (official)", url="https://www.dossierfacile.logement.gouv.fr")]),
    dict(slug="housing-platforms", kind="housing", category="housing", emoji="🔑",
         title="Where to look for student housing",
         summary="We don't list flats ourselves: here are reliable places to look.",
         sections=[dict(title="Platforms", emoji="🔎", body="", items=[
             "Crous residences — cheapest option, apply early.",
             "Private student residences — more expensive, often furnished.",
             "Flatshares (colocation) — popular in Rennes, especially in Villejean and the centre.",
             "Local housing information agency (ADIL) — free legal advice on leases."])],
         links=[dict(label="Crous — find student housing", url="https://trouverunlogement.lescrous.fr"),
                dict(label="ADIL 35 — housing advice in Ille-et-Vilaine", url="https://www.adil35.org"),
                dict(label="Visale guarantee", url="https://www.visale.fr")]),
    dict(slug="rennes-housing-tips", kind="housing", city="Rennes", category="housing", emoji="🏡",
         title="Finding a place in Rennes: tips from students",
         summary="What students who already went through it wish they had known.",
         sections=[dict(title="Students' tips", emoji="💡", body="", items=[
             "The busiest period is June to September: if you arrive in January, there is less competition.",
             "Stay near a metro station: lines a and b connect most campuses.",
             "For ENSAI, living near Rennes train station makes the trip to Ker Lann easy.",
             "Never pay anything before visiting (or a video call) and signing a lease.",
             "Ask on the forum: someone has probably lived in that street."])],
         links=[dict(label="Crous — find student housing", url="https://trouverunlogement.lescrous.fr")]),
    dict(slug="internship-guide", kind="admin_guide", category="internship", emoji="💼",
         title="Internships in France: the essentials",
         summary="How internships work in France, from the internship agreement to the stipend.",
         steps=["Talk to your school's career centre early.",
                "Prepare a one-page CV and a short cover letter.",
                "Apply via job boards, career fairs and spontaneous applications.",
                "Sign the tripartite internship agreement (convention de stage) before starting.",
                "Internships over two months are paid a minimum stipend."],
         links=[dict(label="Service-Public — official information", url="https://www.service-public.fr")]),
]

# --------------------------------------------------------------------------- forum
QUESTIONS = [
    dict(key="q_housing", author="mateo", category="housing", city="Rennes", days_ago=95,
         title="How can I find accommodation in Rennes before arriving?",
         body="I'm coming from Madrid for an Erasmus year and I can't visit flats before I arrive. "
              "Which platforms are reliable, and how do you avoid scams when you're abroad?",
         tags=["rennes", "flatshare", "erasmus"],
         answers=[
             dict(author="sarah", votes=6, accepted=True,
                  body="I found mine from Brest without visiting first. 1) Create your DossierFacile file so landlords "
                       "trust you. 2) Get a Visale guarantee if you have no French guarantor. 3) Ask for a video call "
                       "visit and never pay before signing. 4) Look around metro line a (Villejean, centre): easy for "
                       "every campus. If you're at ENSAI, near the train station is perfect."),
             dict(author="ines", votes=3,
                  body="Flatshares are a great first step: you get furniture, friends and less paperwork. "
                       "Many students post rooms in January when people leave for internships."),
             dict(author="theo", votes=1,
                  body="Apply to the Crous residences as early as possible, even as a backup."),
         ]),
    dict(key="q_caf", author="kwame", category="administration", city="Rennes", days_ago=60,
         title="How do I apply for CAF as an international student?",
         body="I've signed my lease in Rennes. Can I get the housing allowance with a student visa, "
              "and which documents did you need?",
         tags=["caf", "housing-aid", "visa"],
         answers=[
             dict(author="yasmine", votes=5, accepted=True, source="https://www.caf.fr",
                  body="Yes! Apply on caf.fr once you have your lease and a French bank account. I needed my lease, "
                       "my RIB, passport and validated visa. Things change, so check the list on caf.fr — "
                       "and be patient, the first payment took about two months for me."),
             dict(author="lina", votes=2,
                  body="Validate your VLS-TS first: the CAF asked me for the validation proof."),
         ]),
    dict(key="q_master", author="ines", category="academic", school="ur", days_ago=30,
         title="Is a mathematics degree sufficient for the Data Science & ML Master?",
         body="I'm considering a switch. Is a maths bachelor enough to apply, or do they expect a lot of programming?",
         tags=["master", "machine-learning", "admissions"],
         answers=[
             dict(author="hugo", votes=4,
                  body="A maths background is a strength for the theory courses. Do a couple of Python projects "
                       "before applying so you're comfortable with the practical sessions. Admission requirements "
                       "are on the official programme page — always check there."),
         ]),
    dict(key="q_internship", author="mateo", category="internship", city="Rennes", days_ago=20,
         title="How did you find your first internship in Rennes?",
         body="I'm looking for a data or robotics internship next summer. Where do Rennes students usually find offers?",
         tags=["internship", "data", "rennes"],
         answers=[
             dict(author="chloe", votes=4, accepted=True,
                  body="Both of mine came from the school's career fair + a spontaneous application. Rennes has a "
                       "lot of data and mobility start-ups: make a list, write a short tailored email, follow up after "
                       "a week. Happy to review your CV!"),
             dict(author="kwame", votes=2,
                  body="LinkedIn alerts + the career centre's job board. Also go to meetups, people hire through them."),
         ]),
    dict(key="q_assos", author="alex", category="student_life", school="ensai", days_ago=3,
         title="What associations are available at ENSAI?",
         body="I'm arriving in January. Which clubs and associations would you recommend to meet people quickly?",
         tags=["ensai", "associations", "newcomer"],
         answers=[
             dict(author="sarah", votes=3,
                  body="The student union (BDE) organises the welcome events — go to all of them! There's also a "
                       "sports association, a music club and my board games club on Wednesday evenings 🎲"),
             dict(author="chloe", votes=1,
                  body="Join the data science club if you like ML: we do Kaggle-style challenges."),
         ]),
]


def seed(db: Session) -> None:
    tags = {}
    for slug, label in NEED_TAGS.items():
        tags[slug] = Tag(slug=slug, label=label, kind="need")
    for slug, label in SKILL_TAGS.items():
        tags[slug] = Tag(slug=slug, label=label, kind="skill")
    db.add_all(tags.values())

    schools = {}
    for s in SCHOOLS:
        data = {k: v for k, v in s.items() if k not in ("key", "programmes")}
        school = School(**data)
        school.programmes = [Programme(name=n, level=lvl, field=f) for n, lvl, f in s["programmes"]]
        schools[s["key"]] = school
        db.add(school)

    companies = {}
    for c in COMPANIES:
        companies[c["key"]] = Company(**{k: v for k, v in c.items() if k != "key"})
        db.add(companies[c["key"]])
    db.flush()

    password = hash_password(DEMO_PASSWORD)
    people = {}
    for p in PEOPLE:
        fields = {k: v for k, v in p.items() if k not in ("key", "education", "experiences", "tags")}
        profile = Profile(password_hash=password, **fields)
        profile.education = [
            EducationRecord(school_id=schools[k].id, programme=prog, status=st, start_year=a, end_year=b)
            for k, prog, st, a, b in p.get("education", [])
        ]
        profile.experiences = [
            Experience(company_id=companies[k].id, title=t, year=y, field=f, description=d, kind="internship")
            for k, t, y, f, d in p.get("experiences", [])
        ]
        profile.tags = [
            ProfileTag(tag_id=tags[slug].id, intent=intent)
            for intent, slugs in p.get("tags", {}).items() for slug in slugs
        ]
        people[p["key"]] = profile
        db.add(profile)
    db.flush()

    for t in TASKS:
        db.add(TaskTemplate(key=t["key"], title=t["title"], description=t["description"], category=t["category"],
                            conditions=t["conditions"], need=t["need"], resource_slugs=t["resources"],
                            sort_order=t["order"], due_in_days=t.get("due")))

    for r in RESOURCES:
        db.add(Resource(**r))
    db.flush()

    voters = [p for p in people.values() if p.role == "student"]
    for q in QUESTIONS:
        created = now() - timedelta(days=q["days_ago"])
        question = Question(
            author_id=people[q["author"]].id, title=q["title"], body=q["body"], category=q["category"],
            tags=q["tags"], city=q.get("city"), school_id=schools[q["school"]].id if q.get("school") else None,
            created_at=created,
        )
        db.add(question)
        db.flush()
        for i, a in enumerate(q["answers"]):
            author = people[a["author"]]
            answer = Answer(question_id=question.id, author_id=author.id, body=a["body"],
                            source_url=a.get("source"), created_at=created + timedelta(hours=5 + 7 * i))
            db.add(answer)
            db.flush()
            # Alex never votes in the seed, so the live demo can show a fresh vote
            eligible = [v for v in voters if v.id != author.id and v.email != "alex@demo.student"]
            for voter in eligible[: a["votes"]]:
                db.add(Vote(answer_id=answer.id, profile_id=voter.id))
            if a.get("accepted"):
                question.accepted_answer_id = answer.id

    # Connections: Alex has an incoming request and an ongoing conversation
    alex, hugo, mateo = people["alex"], people["hugo"], people["mateo"]
    db.add(Connection(requester_id=mateo.id, recipient_id=alex.id, need="student_life",
                      created_at=now() - timedelta(hours=20),
                      message="Hey Alex! I saw you're also new in Rennes 🙂 A group of international students meets "
                              "at the Thabor park on Saturdays — want to join when you arrive?"))
    convo = Connection(requester_id=alex.id, recipient_id=hugo.id, need="orientation", status="ACCEPTED",
                       created_at=now() - timedelta(days=4), responded_at=now() - timedelta(days=3),
                       message="Hi Hugo, I'm aiming for the Data Science & ML master after ENSAI. Could I ask you "
                               "a few questions about it?")
    db.add(convo)
    db.flush()
    db.add_all([
        Message(connection_id=convo.id, sender_id=alex.id, body=convo.message, created_at=convo.created_at),
        Message(connection_id=convo.id, sender_id=hugo.id, created_at=now() - timedelta(days=3),
                body="Sure! The first semester is heavy on optimisation and probability, your maths degree will help a lot."),
        Message(connection_id=convo.id, sender_id=alex.id, created_at=now() - timedelta(days=2),
                body="Great, thanks! Is it worth doing a Kaggle project before applying?"),
    ])

    # Pending contributions for the moderation queue
    sub1 = Submission(submitter_id=people["chloe"].id, kind="company", created_at=now() - timedelta(days=2),
                      payload=dict(kind="company", name="Rennes Data Hub", city="Rennes", country="France",
                                   website="https://rennes-data-hub.example", sector="Data community",
                                   description="Fictional coworking space and meetup venue for data people."))
    sub1.sources = [SubmissionSource(url="https://rennes-data-hub.example/about", label="Official website")]
    sub2 = Submission(submitter_id=people["mateo"].id, kind="school", created_at=now() - timedelta(days=1),
                      payload=dict(kind="school", name="INSA de Rennes", city="Rennes", country="France",
                                   website="https://www.insa-rennes.fr", school_type="engineering_school",
                                   description="Engineering school on the Beaulieu campus."))
    sub2.sources = [SubmissionSource(url="https://www.insa-rennes.fr", label="Official website")]
    db.add_all([sub1, sub2])
    db.commit()

    for p in people.values():
        if p.role == "student":
            db.refresh(p)
            generate_tasks(db, p)

    # A realistic starting point for Alex: admission confirmed, visa in progress
    db.refresh(alex)
    for task in alex.tasks:
        if task.template.key == "confirm_admission":
            task.status = "done"
            task.completed_at = now() - timedelta(days=5)
        elif task.template.key == "visa_documents":
            task.status = "in_progress"
    db.commit()


def reset_and_seed() -> None:
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    with SessionLocal() as db:
        seed(db)
    print("Database reset with demo data.")


if __name__ == "__main__":
    reset_and_seed()
