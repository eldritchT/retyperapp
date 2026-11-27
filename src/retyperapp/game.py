from aiohttp import web
import socketio
from .wordgen import scatter_words
import time
import asyncio
import logging

sio = socketio.AsyncServer()
app = web.Application()
sio.attach(app)

logging.basicConfig()
logger = logging.getLogger("retyperapp")

clients = []

def get_client(sid):
    return next((item for item in clients if item["sid"] == sid), None)

def get_client_idx(sid):
    return next((i for i, item in enumerate(clients) if item["sid"] == sid), None)

async def index(request):
    with open('web/index.html') as f:
        return web.Response(text=f.read(), content_type='text/html')

@sio.event
def connect(sid, environ):
    logger.info(f"client connected: {sid}")

@sio.event
async def newTyper(sid):
    client = {
        "sid": sid, "playing": False, 
        "current_round": {
            "number": -1, 
            "deadline": 0,
            "string": "",
            "correct_words": [],
            "required_words": 1,
            "guessed_words": 0
        }
    }
    clients.append(client)
    logger.info(f"client registered: {sid}")

async def new_round(sid):
    client = get_client(sid)
    if client:
        if client['playing']:
            idx = clients.index(client)
            deadline = int(time.time() * 1000) + 100000
            clients[idx]['current_round']['number'] += 1
            round_number = clients[idx]['current_round']['number']
            clients[idx]['current_round']['guessed_words'] = 0
            required_words = 0
            if round_number < 4:
                required_words = 1
            if round_number >= 4 and round_number < 9:
                required_words = 2
            if round_number >= 9 and round_number < 14:
                required_words = 3
            if round_number >= 14 and round_number < 19:
                required_words = 4
            if round_number >= 19 and round_number < 24:
                required_words = 5
            gen = scatter_words(min_words=clients[idx]['current_round']['required_words'])
            clients[idx]['current_round']['string'] = gen[0]
            clients[idx]['current_round']['correct_words'] = gen[1]
            clients[idx]['current_round']['required_words'] = required_words
            clients[idx]['current_round']['deadline'] = deadline
            await sio.emit("newRound", (gen[0], deadline), to=sid)
            asyncio.create_task(game_over_at_deadline(sid, deadline))
            logger.info(f"{sid}: rnd {round_number} | words {clients[idx]['current_round']['guessed_words']}/{required_words}")

async def game_over_at_deadline(sid, deadline):
    delay = max(0, deadline / 1000 - time.time())
    await asyncio.sleep(delay)

    client = get_client(sid)
    if (
        client
        and client["playing"]
        and client["current_round"]["deadline"] == deadline
    ):
        client["playing"] = False
        # TODO: implement highscore database
        await sio.emit("typerGameOver", 0, to=sid)

@sio.event
async def typerStart(sid):
    client = get_client(sid)
    if client:
        idx = clients.index(client)
        clients[idx]['playing'] = True
        await new_round(sid)

@sio.event
async def typerAnswer(sid, data):
    client = get_client(sid)
    if client:
        idx = clients.index(client)
        if data.upper() in clients[idx]['current_round']['correct_words']:
            await sio.emit("typerCorrect", data, to=sid)
            clients[idx]['current_round']['correct_words'].remove(data.upper())
            clients[idx]['current_round']['guessed_words'] += 1
            if clients[idx]['current_round']['guessed_words'] >= clients[idx]['current_round']['required_words']:
                await new_round(sid)
        else:
            await sio.emit("typerWrong", data, to=sid)

@sio.event
def disconnect(sid):
    client = get_client(sid)
    if client:
        idx = clients.index(client)
        clients.pop(idx)

app.router.add_static('/static', 'web/static')
app.router.add_get('/', index)

def run(host: str = "127.0.0.1", port: int = 8000):
    web.run_app(app, host=host, port=port)