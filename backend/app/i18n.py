"""French for the texts the API produces itself (roadmap steps, needs, matching reasons, demo blurbs).

The browser sends `X-Lang: fr` or `en` (see frontend/src/api/client.ts); routes that return such texts take
`lang: str = Depends(get_lang)` and pass it down. Content written by students (quests, forum, bios) and the long
guides are returned as written.
"""
from contextvars import ContextVar

from fastapi import Header

SUPPORTED = ("en", "fr")

# The request language, set by the middleware in main.py: for texts built deep inside services
# (e.g. a quest's roadmap-step title) where passing `lang` down every call would be noise.
_request_lang: ContextVar[str] = ContextVar("request_lang", default="en")


def get_lang(x_lang: str | None = Header(default=None)) -> str:
    return x_lang if x_lang in SUPPORTED else "en"


def set_request_lang(value: str | None) -> object:
    return _request_lang.set(value if value in SUPPORTED else "en")


def reset_request_lang(token: object) -> None:
    _request_lang.reset(token)  # type: ignore[arg-type]


def current_lang() -> str:
    return _request_lang.get()


# roadmap steps: key -> (title, description)
TASKS_FR: dict[str, tuple[str, str]] = {
    "confirm_admission": (
        "Confirmer ton admission et t’inscrire",
        "Accepte l’offre, puis fais l’inscription administrative sur le portail de ton école. Garde le certificat de "
        "scolarité : il te servira pour le visa, la banque et la CAF.",
    ),
    "pay_cvec": (
        "Payer la CVEC",
        "La Contribution de vie étudiante et de campus se paie une fois par an, avant l’inscription. Ton école te "
        "demandera l’attestation.",
    ),
    "visa_documents": (
        "Préparer ta demande de visa étudiant",
        "Rassemble tes documents et prends rendez-vous. Commence tôt : les rendez-vous peuvent prendre des semaines.",
    ),
    "validate_visa": (
        "Valider ton visa long séjour en ligne",
        "Un VLS-TS doit être validé en ligne dans les trois mois qui suivent ton arrivée en France.",
    ),
    "find_accommodation": (
        "Trouver un logement",
        "Monte ton dossier locatif, trouve un garant et commence les visites. Les étudiants qui ont déjà trouvé dans "
        "ta ville peuvent beaucoup t’aider.",
    ),
    "health_insurance": (
        "T’inscrire à la Sécurité sociale",
        "Les étudiants internationaux s’inscrivent à l’Assurance Maladie sur un site dédié.",
    ),
    "bank_account": (
        "Ouvrir un compte bancaire français",
        "Il te faut un IBAN français pour le loyer, la CAF et ton forfait téléphone.",
    ),
    "apply_caf": (
        "Demander l’aide au logement (CAF)",
        "Dès que tu as un bail, tu peux demander l’aide au logement en ligne.",
    ),
    "transport_card": (
        "Prendre ta carte de transport",
        "Métro, bus et vélos fonctionnent avec la même carte. Les abonnements moins de 26 ans sont bien moins chers.",
    ),
    "student_associations": (
        "Découvrir les associations étudiantes",
        "Les associations sont le moyen le plus rapide de se faire des amis. La plupart recrutent dès les premières "
        "semaines.",
    ),
    "internship_cv": (
        "Adapter ton CV aux recruteurs français",
        "Une page, un court résumé, tes compétences en avant. Demande à un étudiant qui a déjà fait un stage de le relire.",
    ),
    "internship_apply": (
        "Postuler à 5 offres de stage",
        "Combine sites d’emploi, service carrières de ton école et candidatures spontanées.",
    ),
    "explore_target": (
        "Parler à un étudiant de l’école que tu vises",
        "Rien ne vaut un café avec quelqu’un qui est déjà dans la formation que tu vises.",
    ),
}

CATEGORIES_FR = {
    "Academic": "Études", "Housing": "Logement", "Administration": "Administratif", "Healthcare": "Santé",
    "Money": "Argent", "Integration": "Intégration", "City": "Ville", "Career": "Carrière", "Orientation": "Orientation",
}


def task_text(key: str, title: str, description: str, lang: str) -> tuple[str, str]:
    if lang == "fr" and key in TASKS_FR:
        return TASKS_FR[key]
    return title, description


def category(name: str, lang: str) -> str:
    return CATEGORIES_FR.get(name, name) if lang == "fr" else name


# matching reasons: key -> (English, French); placeholders are filled by reason()
REASONS: dict[str, tuple[str, str]] = {
    "same_city": ("Lives in {city}.", "Vit à {city}."),
    "same_school": ("Same school: {names}.", "Même école : {names}."),
    "target_school": ("Studies or studied at {names}, a school you are aiming for.",
                      "Étudie ou a étudié à {names}, une école que tu vises."),
    "interests": ("Shared interests: {names}.", "Centres d’intérêt communs : {names}."),
    "housing_exp": ("Already found student accommodation in {city}.", "A déjà trouvé un logement étudiant à {city}."),
    "admin_exp": ("Already went through the French paperwork as an international student.",
                  "A déjà fait les démarches françaises en tant qu’étudiant international."),
    "same_origin": ("Also came from {country}.", "Même pays d’origine : {country}."),
    "internship_at": ("Did an internship at {company}.", "A fait un stage chez {company}."),
    "community_one": ("1 accepted answer on {need} questions.", "1 réponse validée sur des questions de {need}."),
    "community_many": ("{n} accepted answers on {need} questions.", "{n} réponses validées sur des questions de {need}."),
    "quest_xp": ("{xp} XP from completed quests.", "{xp} XP gagnés sur des quêtes terminées."),
}

# need names inside sentences ("questions about housing")
NEED_WORDS = {
    "housing": ("housing", "logement"), "administration": ("paperwork", "démarches"),
    "orientation": ("orientation", "orientation"), "internship": ("internship", "stage"),
    "student_life": ("student life", "vie étudiante"),
}

DEMO_BLURBS_FR = {
    "alex@demo.student": "Futur étudiant à l’ENSAI, cherche un logement à Rennes",
    "mateo@demo.student": "Étudiant Erasmus à l’INSA, cherche un stage",
    "sarah@demo.student": "Étudiante en 2e année à l’ENSAI, installée à Rennes",
    "camille@demo.student": "Modératrice : relit les contributions de la communauté",
}


def reason(key: str, lang: str, **values) -> str:
    en, fr = REASONS[key]
    return (fr if lang == "fr" else en).format(**values)


def need_word(need: str, lang: str) -> str:
    en, fr = NEED_WORDS[need]
    return fr if lang == "fr" else en
