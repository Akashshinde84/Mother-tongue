"""Six original beginner lessons. Small builders share structure, not AI-generated content.

Reference checks and scope are documented in CURRICULUM.md. No network/LLM is
used when building, validating, or seeding this versioned bundle.
"""
from copy import deepcopy
from app.catalog import language_entry

VERSION = "starter-v1"
GREETINGS = {
    "en": {
        "hello": "Hello", "thanks": "Thank you", "intro": "My name is …",
        "name": "Ana", "sentence": "My name is Ana.",
        "example": "Hello. My name is Ana.",
        "explanation": "Hello is a general greeting. Thank you expresses gratitude. Put your name after My name is. Start sentences and personal names with capital letters.",
        "fill_prompt": "Complete the English sentence: My ___ is Ana.",
        "fill_answers": ["name"], "fill_explanation": "The expression My name is introduces your name.",
        "source": "https://learnenglish.britishcouncil.org/free-resources/speaking/a1/meeting-new-people",
    },
    "es": {
        "hello": "Hola", "thanks": "Gracias", "intro": "Me llamo …",
        "name": "Ana", "sentence": "Me llamo Ana.",
        "example": "Hola. Me llamo Ana.",
        "explanation": "Hola is a general greeting. Gracias expresses thanks. Put your name directly after Me llamo; do not add es between llamo and your name. Spanish names and sentence openings use capital letters.",
        "fill_prompt": "Complete the Spanish introduction: ___ Ana. Write the two missing words.",
        "fill_answers": ["Me llamo"], "fill_explanation": "Me llamo followed by a name means My name is.",
        "source": "https://www.babbel.com/learn-spanish/newcomer/hello-in-spanish",
    },
    "hi": {
        "hello": "नमस्ते", "thanks": "धन्यवाद", "intro": "मेरा नाम … है",
        "hello_roman": "namaste", "thanks_roman": "dhanyavaad",
        "intro_roman": "mera naam … hai", "name": "Asha",
        "sentence": "मेरा नाम आशा है।", "example": "नमस्ते। मेरा नाम आशा है।",
        "explanation": "नमस्ते is a respectful greeting. धन्यवाद is a polite expression of thanks. In मेरा नाम आशा है, the name comes before है. Roman transliteration is a reading aid; it is not a substitute for listening practice.",
        "fill_prompt": "Complete the Hindi introduction: मेरा नाम आशा ___।",
        "fill_answers": ["है", "hai"], "fill_explanation": "है finishes this introduction: मेरा नाम आशा है।",
        "source": "https://openbooks.lib.msu.edu/basichindi/chapter/greetings/",
    },
}
NUMBERS = {
    "en": {"words": ["one", "two", "three", "four", "five"],
           "roman": ["", "", "", "", ""],
           "note": "These are number words for counting from 1 to 5. Say each word in order, then match written words to digits. A digit such as 3 represents the same quantity as the word three.",
           "source": "https://dictionary.cambridge.org/dictionary/english/three"},
    "es": {"words": ["uno", "dos", "tres", "cuatro", "cinco"],
           "roman": ["", "", "", "", ""],
           "note": "Use uno, dos, tres, cuatro, cinco when counting by themselves. This lesson covers standalone counting words. Using one with a noun can change its form; that grammar is outside this lesson.",
           "source": "https://www.spanishdict.com/guide/numbers"},
    "hi": {"words": ["एक", "दो", "तीन", "चार", "पाँच"],
           "roman": ["ek", "do", "teen", "chaar", "paanch"],
           "note": "These words count from 1 to 5: एक, दो, तीन, चार, पाँच. Match them to the digits 1, 2, 3, 4, 5. पाँच is also commonly written पांच. The Roman spellings here are informal reading aids, not a full pronunciation system.",
           "source": "https://openbooks.lib.msu.edu/basichindi/open/download?type=pdf"},
}


def build_curriculum():
    result = []
    for code in ("en", "es", "hi"):
        entry = language_entry(code)
        name = entry["name"]
        greeting = GREETINGS[code]
        hello, thanks, intro = (greeting[key] for key in ("hello", "thanks", "intro"))
        lesson = {
            "seed_key": f"{VERSION}:{code}:greetings", "curriculum_version": VERSION,
            "language": name, "language_code": code, "level": "beginner", "position": 1,
            "instruction_language": "English", "title": f"First words in {name}",
            "content": f"Greet someone, say thank you, and introduce yourself in {name}.",
            "explanation": greeting["explanation"],
            "objectives": ["Recognize a greeting", "Express thanks", "Introduce yourself with a name"],
            "vocabulary": [hello, thanks, intro],
            "vocabulary_details": [
                {"term": hello, "meaning": "Hello", "transliteration": greeting.get("hello_roman", "")},
                {"term": thanks, "meaning": "Thank you", "transliteration": greeting.get("thanks_roman", "")},
                {"term": intro, "meaning": "My name is …", "transliteration": greeting.get("intro_roman", "")},
            ],
            "examples": [{"text": greeting["example"], "translation": f"Hello. My name is {greeting['name']}.",
                          "note": "Replace the example name with your own name."},
                         {"text": thanks + ("।" if code == "hi" else "."), "translation": "Thank you.",
                          "note": "Use this expression to acknowledge help."}],
            "exercises": [
                {"id": "thanks", "prompt": f"Write the {name} expression for Thank you.",
                 "hint": "Use the vocabulary list. Hindi answers may use its displayed Roman transliteration.",
                 "accepted_answers": [thanks] + ([greeting["thanks_roman"], "dhanyavad"] if code == "hi" else []),
                 "explanation": f"{thanks} is the expression for Thank you."},
                {"id": "introduction", "prompt": greeting["fill_prompt"],
                 "hint": "Look at the example introduction. Hindi answers may use Roman transliteration.",
                 "accepted_answers": greeting["fill_answers"], "explanation": greeting["fill_explanation"]},
            ], "references": [greeting["source"]],
        }
        questions = [
            {"question": f"Which {name} expression is a greeting?", "options": [hello, thanks, intro],
             "correct_index": 0, "explanation": f"{hello} greets someone; the other expressions thank someone or introduce a name."},
            {"question": f"Which {name} expression thanks someone?", "options": [intro, thanks, hello],
             "correct_index": 1, "explanation": f"Use {thanks} to say Thank you."},
            {"question": f"Which {name} expression gives the speaker's name?", "options": [hello, thanks, greeting["sentence"]],
             "correct_index": 2, "explanation": f"{greeting['sentence']} means My name is {greeting['name']}."},
        ]
        result.append({"lesson": lesson, "questions": questions})

        numbers = NUMBERS[code]
        words = numbers["words"]
        lesson = {
            "seed_key": f"{VERSION}:{code}:numbers", "curriculum_version": VERSION,
            "language": name, "language_code": code, "level": "beginner", "position": 2,
            "instruction_language": "English", "title": f"Count to five in {name}",
            "content": f"Read and recognize the {name} counting words for 1 to 5.",
            "explanation": numbers["note"], "objectives": ["Count from 1 to 5", "Match number words to digits"],
            "vocabulary": words,
            "vocabulary_details": [{"term": word, "meaning": f"{index + 1} ({['one', 'two', 'three', 'four', 'five'][index]})",
                                    "transliteration": numbers["roman"][index]} for index, word in enumerate(words)],
            "examples": [{"text": ", ".join(words[:3]), "translation": "one, two, three", "note": "Count the first three numbers in order."},
                         {"text": ", ".join(words), "translation": "one, two, three, four, five", "note": "The complete counting sequence for this lesson."}],
            "exercises": [
                {"id": "two", "prompt": f"Write the {name} word for 2.",
                 "hint": "Native script or the displayed Roman transliteration is accepted for Hindi.",
                 "accepted_answers": [words[1]] + ([numbers["roman"][1]] if code == "hi" else []),
                 "explanation": f"{words[1]} represents the quantity 2."},
                {"id": "five", "prompt": f"Write the {name} word for 5.",
                 "hint": "Native script or the displayed Roman transliteration is accepted for Hindi.",
                 "accepted_answers": [words[4]] + ([numbers["roman"][4], "पांच"] if code == "hi" else []),
                 "explanation": f"{words[4]} represents the quantity 5."},
            ], "references": [numbers["source"]],
        }
        questions = [
            {"question": f"Choose the {name} word for 1.", "options": [words[1], words[0], words[4]],
             "correct_index": 1, "explanation": f"{words[0]} is 1; {words[1]} is 2 and {words[4]} is 5."},
            {"question": f"Choose the {name} word for 3.", "options": [words[2], words[3], words[1]],
             "correct_index": 0, "explanation": f"{words[2]} represents 3."},
            {"question": f"Choose the {name} word for 5.", "options": [words[0], words[1], words[4]],
             "correct_index": 2, "explanation": f"{words[4]} represents 5, the final number in this lesson."},
        ]
        result.append({"lesson": lesson, "questions": questions})
    validate_curriculum(result)
    return deepcopy(result)


def validate_curriculum(bundle):
    from app.models import LessonOut
    seen = set()
    for item in bundle:
        lesson, questions = item["lesson"], item["questions"]
        entry = language_entry(lesson["language_code"])
        if (not entry or entry["name"] != lesson["language"] or lesson["level"] != "beginner"
            or lesson["seed_key"] in seen or not lesson["explanation"] or not lesson["examples"]):
            raise ValueError("Invalid curriculum language, level, content, or identity")
        seen.add(lesson["seed_key"])
        LessonOut.model_validate({**lesson, "id": "validation-only"})
        if lesson["vocabulary"] != [word["term"] for word in lesson["vocabulary_details"]]:
            raise ValueError("Vocabulary does not match detailed entries")
        exercise_ids = set()
        for exercise in lesson["exercises"]:
            if exercise["id"] in exercise_ids or not exercise["accepted_answers"] or not exercise["explanation"]:
                raise ValueError("Invalid practice exercise")
            exercise_ids.add(exercise["id"])
        if not questions:
            raise ValueError("Empty curriculum quiz")
        for question in questions:
            if (len(set(question["options"])) != len(question["options"])
                or not 0 <= question["correct_index"] < len(question["options"])
                or not question["explanation"]):
                raise ValueError("Invalid curriculum quiz question")
