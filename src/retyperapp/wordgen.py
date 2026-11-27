import random
import string
import os.path as op

WORDLIST = [
    "deviant", "device", "eclipse", "essence", 
    "hollow", "image", "imitation", "isolation", 
    "loop", "mirror", "mother", "nothing", "null", 
    "overload", "pattern", "rabbit", "resonance", 
    "spell", "trinity", "sequence", "reality",
    "surface", "vacuum", "shimmer", "drone",
    "frenzy", "shadow", "mouth", "million",
    "glow", "parasite", "string", "obscure",
    "angel", "skin"
]

def get_wordlist(path: str | None = None):
    if path is None:
        return WORDLIST
    else:
        if op.isfile(path):
            f = open(path, "r")
            lines = f.read().splitlines()
            words = []
            for l in lines:
                l = l.strip()
                if l != "":
                    words.append(l)
            return words
        else:
            raise FileNotFoundError("wordlist path is not a file or doesn't exist")

def scatter_words(words: list[str] | None = None, length: int = 500, min_words: int = 1, max_words: int = 3, seed: int | float | str | bytes | bytearray = None):
    "generates a string for the player to find words in"
    if words is None:
        words = get_wordlist()
    rng = random.Random(seed)
    chars = [None] * length

    usable = [w.upper() for w in words if w and len(w) <= length]
    if not usable:
        return "".join(rng.choices(string.ascii_uppercase, k=length))

    count = rng.randint(min_words, min(max_words, len(usable)))
    selected = rng.sample(usable, count)

    for word in sorted(selected, key=len, reverse=True):
        starts = [
            i for i in range(length - len(word) + 1)
            if all(chars[j] is None for j in range(i, i + len(word)))
        ]
        if starts:
            start = rng.choice(starts)
            chars[start:start + len(word)] = word

    return ("".join(
        char if char is not None else rng.choice(string.ascii_uppercase)
        for char in chars
    ), selected)