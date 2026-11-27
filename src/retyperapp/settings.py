from decouple import config

HOST = config("HOST", cast=str, default="0.0.0.0")
PORT = config("PORT", cast=int, default=8000)
WORDLIST = config("WORDLIST", cast=str, default=None)