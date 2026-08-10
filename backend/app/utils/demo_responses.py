"""
Demo fallback responses for when Gemini API key is not configured.
Provides realistic mock data so the app remains functional for testing/demo.
"""

import random

MARATHI_GREETINGS = [
    "नमस्कार! आपण विचारलेल्या प्रश्नाचे उत्तर खालीलप्रमाणे आहे.",
    "हा एक अतिशय चांगला प्रश्न आहे. चला सोप्या भाषेत समजून घेऊ.",
    "तुमच्या प्रश्नाचे उत्तर आम्ही सोप्या मराठीत देण्याचा प्रयत्न करत आहोत.",
]

SIMPLE_EXPLANATIONS = [
    "या विषयाचा अर्थ असा आहे की, निसर्गातील प्रत्येक गोष्ट एकमेकांशी जोडलेली असते. "
    "उदाहरणार्थ, झाडे आपल्याला ऑक्सिजन देतात आणि आपण त्यांना कार्बन डायऑक्साइड देतो. "
    "हे एक साधे पण महत्त्वाचे चक्र आहे.",
    "सोप्या शब्दात सांगायचे तर, ही संकल्पना आपल्या दैनंदिन जीवनात खूप उपयुक्त आहे. "
    "यामुळे आपण गोष्टी अधिक चांगल्या प्रकारे समजू शकतो आणि शिकू शकतो.",
    "हे उदाहरण पाहा - जसे आपण शाळेत शिकतो, तसेच निसर्गातील प्रत्येक गोष्ट शिकत असते. "
    "एकमेकांकडून शिकणे हा या संकल्पनेचा मुख्य भाग आहे.",
]

MARATHI_TRANSLATION_PREFIXES = [
    "या वाक्याचा मराठी अनुवाद असा आहे: ",
    "खाली दिलेला मजकूर मराठी भाषेत अनुवादित केला आहे: ",
    "या इंग्रजी मजकूराचा सोपा मराठी अनुवाद: ",
]


def get_demo_translated_text(source_text: str) -> str:
    """Generate a realistic demo Marathi translation."""
    prefix = random.choice(MARATHI_TRANSLATION_PREFIXES)

    if len(source_text) < 20:
        return f"{prefix}शिक्षण हे जीवनाचा पाया आहे. प्रत्येक मुलाला शिक्षणाचा अधिकार आहे."

    words = source_text.split()
    simple_words = [
        "ज्ञान", "शिक्षण", "विद्यार्थी", "शाळा", "अभ्यास", "पुस्तक", "धडा",
        "विषय", "शिक्षक", "वर्ग", "बोध", "समजून", "सोपे", "उदाहरण", "निसर्ग",
        "विज्ञान", "गणित", "इतिहास", "भाषा", "संस्कृती"
    ]
    demo_translation = f"{prefix} {' '.join(random.sample(simple_words, min(5, len(simple_words))))}. "
    demo_translation += f"या धड्यात आपण {words[0] if words else 'या विषया'}बद्दल शिकणार आहोत. "
    demo_translation += "हे खूप महत्त्वाचे आहे कारण यामुळे आपल्याला नवीन गोष्टी शिकायला मिळतात."

    return demo_translation


def get_demo_simplified_text(source_text: str) -> str:
    """Generate a realistic demo simplified explanation."""
    explanation = random.choice(SIMPLE_EXPLANATIONS)

    words = source_text.split()
    topic = words[0] if words else "हा विषय"

    return (
        f"चला {topic} हा विषय सोप्या भाषेत समजून घेऊ.\n\n"
        f"{explanation}\n\n"
        f"मुख्य मुद्दे:\n"
        f"१. ही संकल्पना आपल्याला दररोजच्या जीवनात दिसते\n"
        f"२. यामुळे आपण गोष्टी सोप्या पद्धतीने समजू शकतो\n"
        f"३. हे शिकण्यासाठी कोणतेही विशेष साधन लागत नाही\n"
        f"४. आपण आपल्या आजूबाजूला पाहून हे सहज शिकू शकतो"
    )


def get_demo_doubt_answer(question: str) -> str:
    """Generate a realistic demo answer to a student's doubt."""
    greeting = random.choice(MARATHI_GREETINGS)

    words = question.split()
    topic = words[0] if words else "तुमचा प्रश्न"

    return (
        f"{greeting}\n\n"
        f"तुम्ही विचारलेल्या '{question[:50]}{'...' if len(question) > 50 else ''}' या प्रश्नाचे उत्तर असे आहे:\n\n"
        f"{random.choice(SIMPLE_EXPLANATIONS)}\n\n"
        f"थोडक्यात:\n"
        f"• {topic} ही एक महत्त्वाची संकल्पना आहे\n"
        f"• हे आपण आपल्या दैनंदिन जीवनात पाहू शकतो\n"
        f"• याचे सोपे उदाहरण म्हणजे निसर्गातील परस्परसंबंध\n\n"
        f"तुम्हाला अजून काही शंका असल्यास विचारा!"
    )