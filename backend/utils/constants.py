"""Shared constants used across services and API layers."""
from __future__ import annotations

from enum import Enum


class Tool(str, Enum):
    HUMANIZER = "humanizer"
    PARAPHRASER = "paraphraser"
    GRAMMAR = "grammar"
    DETECTOR = "detector"
    SUMMARIZER = "summarizer"
    TRANSLATOR = "translator"
    CITATION = "citation"


TOOL_LABELS: dict[str, str] = {
    Tool.HUMANIZER: "Humanizer",
    Tool.PARAPHRASER: "Paraphraser",
    Tool.GRAMMAR: "Grammar Checker",
    Tool.DETECTOR: "AI Detector",
    Tool.SUMMARIZER: "Summarizer",
    Tool.TRANSLATOR: "Translator",
    Tool.CITATION: "Citation Generator",
}

HUMANIZER_MODES = ("standard", "academic", "casual", "formal", "creative", "simple")
PARAPHRASE_MODES = ("standard", "fluency", "formal", "creative", "shorten", "expand")
SUMMARY_LENGTHS = ("short", "medium", "long")
SUMMARY_FORMATS = ("paragraph", "bullets")
CITATION_STYLES = ("apa", "mla", "ieee", "chicago", "harvard")
EXPORT_FORMATS = ("txt", "md", "docx", "pdf")
ALLOWED_UPLOAD_EXTENSIONS = (".txt", ".md", ".docx", ".pdf")

# Display name → NLLB-200 FLORES code. A curated subset of the 200 supported
# languages; any valid FLORES code is also accepted by the API.
LANGUAGES: dict[str, str] = {
    "English": "eng_Latn",
    "Spanish": "spa_Latn",
    "French": "fra_Latn",
    "German": "deu_Latn",
    "Italian": "ita_Latn",
    "Portuguese": "por_Latn",
    "Dutch": "nld_Latn",
    "Russian": "rus_Cyrl",
    "Ukrainian": "ukr_Cyrl",
    "Polish": "pol_Latn",
    "Turkish": "tur_Latn",
    "Arabic": "arb_Arab",
    "Hebrew": "heb_Hebr",
    "Persian": "pes_Arab",
    "Hindi": "hin_Deva",
    "Bengali": "ben_Beng",
    "Tamil": "tam_Taml",
    "Telugu": "tel_Telu",
    "Kannada": "kan_Knda",
    "Malayalam": "mal_Mlym",
    "Marathi": "mar_Deva",
    "Gujarati": "guj_Gujr",
    "Punjabi": "pan_Guru",
    "Urdu": "urd_Arab",
    "Chinese (Simplified)": "zho_Hans",
    "Chinese (Traditional)": "zho_Hant",
    "Japanese": "jpn_Jpan",
    "Korean": "kor_Hang",
    "Vietnamese": "vie_Latn",
    "Thai": "tha_Thai",
    "Indonesian": "ind_Latn",
    "Malay": "zsm_Latn",
    "Filipino": "tgl_Latn",
    "Swahili": "swh_Latn",
    "Greek": "ell_Grek",
    "Swedish": "swe_Latn",
    "Norwegian": "nob_Latn",
    "Danish": "dan_Latn",
    "Finnish": "fin_Latn",
    "Czech": "ces_Latn",
    "Romanian": "ron_Latn",
    "Hungarian": "hun_Latn",
}

# Phrases strongly associated with LLM-generated prose; used by the humanizer
# (to rewrite) and the lite AI-detector (as a signal).
AI_TELL_PHRASES: dict[str, str] = {
    "delve into": "look at",
    "delves into": "looks at",
    "it is important to note that": "",
    "it's important to note that": "",
    "it is worth noting that": "",
    "in today's fast-paced world": "these days",
    "in today's digital age": "today",
    "in conclusion": "all in all",
    "furthermore": "also",
    "moreover": "plus",
    "additionally": "also",
    "utilize": "use",
    "utilizes": "uses",
    "utilizing": "using",
    "leverage": "use",
    "leveraging": "using",
    "a testament to": "proof of",
    "plays a crucial role": "is central",
    "plays a vital role": "is vital",
    "navigate the complexities": "deal with the details",
    "in the realm of": "in",
    "tapestry": "mix",
    "seamlessly": "smoothly",
    "seamless": "smooth",
    "robust": "solid",
    "comprehensive": "thorough",
    "facilitate": "help",
    "endeavor": "effort",
    "paramount": "essential",
    "myriad": "many",
    "embark on": "start",
    "harness the power of": "use",
    "unlock the potential": "make the most",
    "ever-evolving": "changing",
    "game-changer": "big shift",
    "cutting-edge": "modern",
}

# Register-appropriate overrides for academic/formal tones.
FORMAL_TELL_OVERRIDES: dict[str, str] = {
    "furthermore": "in addition", "moreover": "further", "additionally": "in addition",
    "in conclusion": "overall", "in today's fast-paced world": "today", "a testament to": "evidence of",
    "plays a crucial role": "is central", "game-changer": "major development", "harness the power of": "use",
}

# Contractions used by humanizer (casual tone) and expanded for formal tones.
CONTRACTIONS: dict[str, str] = {
    "do not": "don't", "does not": "doesn't", "did not": "didn't", "is not": "isn't",
    "are not": "aren't", "was not": "wasn't", "were not": "weren't", "cannot": "can't",
    "can not": "can't", "will not": "won't", "would not": "wouldn't", "should not": "shouldn't",
    "could not": "couldn't", "have not": "haven't", "has not": "hasn't", "had not": "hadn't",
    "it is": "it's", "that is": "that's", "there is": "there's", "we are": "we're",
    "they are": "they're", "you are": "you're", "I am": "I'm", "let us": "let's",
    "we have": "we've", "they have": "they've", "you will": "you'll", "we will": "we'll",
}

# Small, conservative synonym table for the lite paraphraser.
SYNONYMS: dict[str, list[str]] = {
    "important": ["key", "crucial", "significant"], "help": ["assist", "support", "aid"],
    "show": ["reveal", "demonstrate", "indicate"], "shows": ["reveals", "demonstrates", "indicates"],
    "use": ["apply", "employ"], "uses": ["applies", "employs"], "many": ["numerous", "plenty of", "a lot of"],
    "big": ["large", "major", "sizable"], "small": ["minor", "modest", "little"],
    "quickly": ["rapidly", "swiftly", "fast"], "often": ["frequently", "regularly"],
    "begin": ["start", "kick off"], "start": ["begin", "launch"], "end": ["finish", "conclude"],
    "get": ["obtain", "gain", "receive"], "gets": ["obtains", "gains", "receives"],
    "think": ["believe", "consider"], "idea": ["concept", "notion"], "problem": ["issue", "challenge"],
    "problems": ["issues", "challenges"], "result": ["outcome", "consequence"],
    "results": ["outcomes", "findings"], "improve": ["enhance", "boost", "refine"],
    "increase": ["raise", "boost", "grow"], "decrease": ["reduce", "lower", "cut"],
    "difficult": ["hard", "tough", "challenging"], "easy": ["simple", "straightforward"],
    "change": ["shift", "alter", "adjust"], "changes": ["shifts", "adjustments"],
    "need": ["require"], "needs": ["requires"], "allow": ["let", "enable", "permit"],
    "allows": ["lets", "enables", "permits"], "provide": ["offer", "supply", "give"],
    "provides": ["offers", "supplies", "gives"], "people": ["individuals", "folks"],
    "main": ["primary", "principal", "chief"], "goal": ["aim", "objective", "target"],
    "method": ["approach", "technique", "way"], "methods": ["approaches", "techniques"],
    "however": ["but", "still", "even so"], "therefore": ["so", "thus", "as a result"],
    "also": ["too", "as well", "in addition"], "because": ["since", "as"],
    "very": ["highly", "extremely", "really"], "good": ["solid", "strong", "great"],
    "bad": ["poor", "weak"], "new": ["fresh", "novel", "recent"], "find": ["discover", "identify"],
    "found": ["discovered", "identified"], "choose": ["pick", "select"], "keep": ["maintain", "retain"],
    "explain": ["clarify", "describe"], "create": ["build", "develop", "form"],
    "different": ["distinct", "varied", "various"], "clear": ["obvious", "evident", "plain"],
    "example": ["instance", "case"], "simple": ["basic", "plain"], "ensure": ["make sure", "guarantee"],
    "benefit": ["advantage", "upside"], "benefits": ["advantages", "upsides"],
    "focus": ["concentrate", "center"], "common": ["typical", "widespread", "usual"],
    "organizations": ["companies", "firms", "institutions"], "businesses": ["companies", "firms"],
    "industries": ["sectors", "fields"], "transforming": ["reshaping", "changing"],
    "transform": ["reshape", "change"], "journey": ["path", "process"], "landscape": ["field", "environment"],
    "role": ["part", "function"], "workflows": ["processes", "routines"], "potential": ["promise", "possibilities"],
    "solutions": ["approaches", "options"], "tools": ["instruments", "resources"], "ensure": ["make sure"],
    "significant": ["notable", "considerable"], "approach": ["method", "strategy"], "research": ["study", "work"],
    "understand": ["grasp", "see"], "discuss": ["examine", "explore"], "achieve": ["reach", "attain"],
    "major": ["key", "leading"], "rapid": ["quick", "fast"], "crucial": ["vital", "essential"],
    "complex": ["intricate", "complicated"], "various": ["several", "different"], "obtain": ["get", "acquire"],
}

# Plain-language swaps for the "simple" humanizer mode.
SIMPLE_WORDS: dict[str, str] = {
    "approximately": "about", "commence": "start", "demonstrate": "show", "subsequently": "later",
    "numerous": "many", "sufficient": "enough", "obtain": "get", "purchase": "buy",
    "assist": "help", "individuals": "people", "regarding": "about", "prior to": "before",
    "in order to": "to", "consequently": "so", "nevertheless": "still", "methodology": "method",
    "optimal": "best", "endeavour": "try", "terminate": "end", "magnitude": "size",
}

# Informal → formal swaps for formal/academic paraphrase modes.
FORMAL_WORDS: dict[str, str] = {
    "a lot of": "a great deal of", "lots of": "many", "kids": "children", "get": "obtain",
    "big": "substantial", "really": "genuinely", "pretty": "fairly", "stuff": "material",
    "things": "factors", "buy": "purchase", "show": "demonstrate", "help": "assist",
    "start": "commence", "try": "attempt", "enough": "sufficient", "about": "approximately",
}

# Wordy phrase → concise replacement (shorten mode, grammar style checks).
WORDY_PHRASES: dict[str, str] = {
    "in order to": "to", "due to the fact that": "because", "at this point in time": "now",
    "a large number of": "many", "in the event that": "if", "for the purpose of": "for",
    "with regard to": "about", "in spite of the fact that": "although", "is able to": "can",
    "are able to": "can", "has the ability to": "can", "at the present time": "currently",
    "in the near future": "soon", "the majority of": "most", "on a daily basis": "daily",
    "it is clear that": "clearly", "as a matter of fact": "in fact", "each and every": "every",
}
FILLER_WORDS = ("very", "really", "basically", "actually", "literally", "quite", "just")

# Frequent misspellings → correction (lite grammar engine).
MISSPELLINGS: dict[str, str] = {
    "teh": "the", "recieve": "receive", "recieved": "received", "definately": "definitely",
    "alot": "a lot", "seperate": "separate", "occured": "occurred", "occurence": "occurrence",
    "untill": "until", "wich": "which", "becuase": "because", "thier": "their", "beleive": "believe",
    "acheive": "achieve", "adress": "address", "begining": "beginning", "calender": "calendar",
    "collegue": "colleague", "comming": "coming", "concious": "conscious", "embarass": "embarrass",
    "enviroment": "environment", "existance": "existence", "goverment": "government",
    "grammer": "grammar", "happend": "happened", "independant": "independent",
    "knowlege": "knowledge", "neccessary": "necessary", "noticable": "noticeable",
    "occassion": "occasion", "persue": "pursue", "posession": "possession", "prefered": "preferred",
    "publically": "publicly", "realy": "really", "refered": "referred", "relevent": "relevant",
    "responsability": "responsibility", "succesful": "successful", "suprise": "surprise",
    "tommorow": "tomorrow", "tounge": "tongue", "truely": "truly", "wierd": "weird",
    "writting": "writing", "accomodate": "accommodate", "arguement": "argument",
    "buisness": "business", "comittee": "committee", "dissapoint": "disappoint",
    "excercise": "exercise", "foriegn": "foreign", "guage": "gauge", "immediatly": "immediately",
    "libary": "library", "maintainance": "maintenance", "millenium": "millennium",
    "mispell": "misspell", "paralell": "parallel", "reccomend": "recommend", "rythm": "rhythm",
    "sieze": "seize", "threshhold": "threshold", "wether": "whether", "youre": "you're",
    "dont": "don't", "doesnt": "doesn't", "didnt": "didn't", "cant": "can't", "wont": "won't",
    "isnt": "isn't", "wasnt": "wasn't", "shouldnt": "shouldn't", "couldnt": "couldn't",
}

STOPWORDS = frozenset("""
a about above after again against all am an and any are aren't as at be because been before being
below between both but by can can't cannot could couldn't did didn't do does doesn't doing don't down
during each few for from further had hadn't has hasn't have haven't having he he'd he'll he's her here
here's hers herself him himself his how how's i i'd i'll i'm i've if in into is isn't it it's its itself
let's me more most mustn't my myself no nor not of off on once only or other ought our ours ourselves
out over own same shan't she she'd she'll she's should shouldn't so some such than that that's the their
theirs them themselves then there there's these they they'd they'll they're they've this those through
to too under until up very was wasn't we we'd we'll we're we've were weren't what what's when when's where
where's which while who who's whom why why's with won't would wouldn't you you'd you'll you're you've your
yours yourself yourselves also may might must shall will just one two can like get got many much use used
using however therefore thus within without upon via per new make made well even still yet
""".split())

TOOL_VERBS: dict[str, str] = {
    "humanizer": "Humanized", "paraphraser": "Paraphrased", "grammar": "Checked grammar of",
    "detector": "Scanned", "summarizer": "Summarized", "translator": "Translated", "citation": "Cited",
}
