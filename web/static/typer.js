const defaultConfig = {}
defaultConfig.volume = 100
defaultConfig.screensaver = true
let config = defaultConfig
!localStorage.getItem('config')
    ? localStorage.setItem('config', JSON.stringify(config))
    : ((config = localStorage.getItem('config')), (config = JSON.parse(config)))
let volumeCFG = (0.2 * Number(config.volume)) / 100
const corrSFX = document.getElementById('corrSFX'),
    loseSFX = document.getElementById('loseSFX'),
    cdSFX = document.getElementById('cdSFX'),
    wrongSFX = document.getElementById('wrongSFX'),
    gameTheme = document.getElementById('gameTheme')
gameTheme.onended = (event) => {
    gameTheme.play()
}
let audios = document.getElementsByTagName('audio')
for (let i = 0; i < audios.length; i++) {
    console.log(i)
    audios[i].volume = volumeCFG
}
const socket = io();
const canvas = document.getElementById('canvas')
canvas.height = window.innerHeight
canvas.width = window.innerWidth
const ctx = canvas.getContext('2d'),
    mWhite = '#ac3232',
    mGrey = '#52263e',
    mBlack = '#0d0d14'
var text = '',
    state = 0
let startTxt = [
    'Igetupthenextmorningandstartalloveragain',
    'Whereallthosethingsgotstarted',
    'Itakeacoupleofdeepbreathsandstartrunningagain',
    'Ilosethegroundbeneathmyfeetandstartfalling',
    'Thesilhouettetremblesandthenstartsslowlyglidingtowardme',
    'startgettingusedtoyournewlife',
    'ThefireflystartsglowingbrightlyassoonasItouchit',
]
for (let i = 0; i < 3; i++) {
    let rq = Math.floor(Math.random() * startTxt.length)
    text += startTxt[rq]
    startTxt.splice(rq, 1)
}
text = text.toUpperCase().repeat(5)
var newText = null,
    textToPrint = '',
    repeatText = true,
    obfRandArr = [],
    obfStartTime = 0,
    obfProgress = 0,
    obfFadeIn = true,
    obfText = ''
let selection = '',
    addChars = '',
    freaky = false,
    score = 0,
    startTime = 0,
    endTime = 0,
    oldEndTime = 0,
    borderType = Math.floor(Math.random() * 4)
socket.on('fakOff', function () {
    window.location.href = '/'
})
socket.on('close', function () {
    close()
})
socket.on('newRound', async function (roundText, roundEndTime) {
    oldEndTime = Date.now()
    endTime = roundEndTime
    newText = roundText
    state != 1 && ((gameTheme.currentTime = 0), (state = 1))
    cdSFX.pause()
    cdSFX.currentTime = 0
    updateTitle()
    await wait(50)
    gameTheme.paused && gameTheme.play()
    requestAnimationFrame(obfStart)
    repeatText = false
})
socket.on('typerCorrect', function (correctWord) {
    playSFX(corrSFX)
    text = text.replace(
        correctWord.toUpperCase(),
        ' '.repeat(correctWord.length)
    )
    score += 1
    updateTitle()
    drawText()
})
socket.on('typerWrong', function () {
    playSFX(wrongSFX)
})
socket.on('typerGameOver', function (highscore) {
    repeatText = true
    endTime = 0
    freaky = true
    state = 0
    newText = (
        'GAMEOVERSCORE' +
        score +
        (score > highscore ? 'NEWHIGHSCORE' : 'HIGHSCORE' + highscore) +
        'STARTAGAIN'
    ).repeat(10)
    gameTheme.pause()
    playSFX(loseSFX)
    requestAnimationFrame(obfStart)
})
socket.emit('newTyper')
requestAnimationFrame(obfStart)

function drawText() {
    ctx.fillStyle = mBlack
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    let textLength = text.length,
        area = canvas.width * canvas.height,
        areaPerChar = Math.floor(area / textLength),
        fontSize = Math.sqrt(areaPerChar)
    area = (canvas.width - fontSize) * (canvas.height - fontSize)
    areaPerChar = Math.floor(area / textLength)
    fontSize = Math.sqrt(areaPerChar)
    let columns = Math.floor(canvas.width / fontSize),
        selectionRegex = RegExp('(?:' + selection.toUpperCase() + ')', 'g'),
        highlightedText = (
            text + addChars.slice(0, columns - (textLength % columns))
        ).replace(selectionRegex, selection.toLowerCase())
    repeatText
        ? (addChars = text.slice(0, columns - (textLength % columns)))
        : (addChars =
            addChars.length < columns - (textLength % columns)
                ? addChars +
                randomChars(
                    columns - (textLength % columns) - addChars.length,
                    false
                )
                : addChars)
    textToPrint = text + addChars.slice(0, columns - (textLength % columns))
    let lineHeight =
        (window.innerHeight - (textLength / columns) * fontSize) /
        (textLength / columns)
    ctx.fillStyle = mGrey
    ctx.font = fontSize + 'px monospace'
    for (i in textToPrint) {
        if (i < highlightedText.length) {
            ctx.fillStyle =
                highlightedText[i] == highlightedText[i].toLowerCase() ? mWhite : mGrey
        }
        if (
            obfFadeIn
                ? obfRandArr[i] + obfProgress < 1
                : obfRandArr[i] + obfProgress > 1
        ) {
            ctx.fillStyle = mBlack
        }
        ctx.fillText(
            textToPrint[i],
            Math.floor(i % columns) * (canvas.width / columns) + fontSize / 4,
            (canvas.height / Math.ceil(textLength / columns)) *
            Math.floor(i / columns) +
            fontSize / 1.25
        )
    }
}

function tick(timestamp) {
    if (state == 1) {
        drawBorder()
        if (endTime && endTime - Date.now() < 5000) {
            if (cdSFX.paused) {
                cdSFX.play()
            }
            gameTheme.volume = Math.max(
                (volumeCFG * (endTime - Date.now() - 100)) / 5000,
                0
            )
        } else {
            if (gameTheme.volume != volumeCFG) {
                gameTheme.volume = Math.min(
                    Math.max(
                        volumeCFG * ((Date.now() - oldEndTime) / 5000),
                        gameTheme.volume
                    ),
                    volumeCFG
                )
            }
        }
    }
    requestAnimationFrame(tick)
}
requestAnimationFrame(tick)

function randomChars(count, includeVowels = true) {
    let letters = 'ABCDEFGHIJKLMNOPRQSTUVWXYZ',
        consonants = 'BCDFGHJKLMNPRSTVWXZ',
        charset = includeVowels ? letters : consonants,
        result = ''
    for (let i = 0; i < count; i++) {
        result += charset[Math.round(Math.random() * (charset.length - 1))]
    }
    return result
}

function submit(input) {
    if (obfProgress % 1 == 0) {
        switch (state) {
            case 0:
                if (input == 'START') {
                    state = 1
                    score = 0
                    requestAnimationFrame(obfStart)
                    socket.emit('typerStart')
                }
                break
            case 1:
                socket.emit('typerAnswer', input.toLowerCase())
                break
            default:
                break
        }
        selection = ''
    }
}

function obfStart(timestamp) {
    drawText()
    const lengthObj = { length: textToPrint.length }
    obfRandArr = Array.from(lengthObj, () => Math.random())
    obfStartTime = timestamp
    requestAnimationFrame(obfTick)
    obfFadeIn = obfProgress == 1 ? !obfFadeIn : obfFadeIn
}
requestAnimationFrame(obfStart)

function obfTick(timestamp) {
    if (freaky) {
        const lengthObj = { length: textToPrint.length }
        obfRandArr = Array.from(lengthObj, () => Math.random())
    }
    obfProgress = Math.min((timestamp - obfStartTime) / 1000 / 2, 1)
    obfProgress =
        obfProgress < 0.5
            ? 4 * obfProgress * obfProgress * obfProgress
            : 1 - Math.pow(-2 * obfProgress + 2, 3) / 2
    if (obfProgress < 1) {
        requestAnimationFrame(obfTick)
    } else {
        if (newText !== null) {
            text = newText
            newText = null
            freaky = false
            addChars = ''
            obfStart(timestamp)
            return
        } else {
            ; (borderType = Math.floor(Math.random() * 4)), (startTime = Date.now())
        }
    }
    drawText()
}

window.addEventListener('resize', () => {
    canvas.height = window.innerHeight
    canvas.width = window.innerWidth
    drawText()
})

window.addEventListener('keydown', (event) => {
    let letters = 'ABCDEFGHIJKLMNOPRQSTUVWXYZ'
    if (event.key == 'Backspace') {
        selection = selection.substring(0, selection.length - 1)
    } else {
        if (selection && event.key == 'Enter') {
            submit(selection)
        } else {
            if (letters.indexOf(event.key.toUpperCase()) != -1) {
                let nextSelectionRegex = new RegExp(
                    '(?:' + (selection.toUpperCase() + event.key.toUpperCase()) + ')',
                    'g'
                )
                if (nextSelectionRegex.test(text)) {
                    selection += event.key.toUpperCase()
                }
            }
        }
    }
    updateTitle()
    drawText()
})

function updateTitle() {
    let title = 'S: ' + score + ' | ' + selection
    document.getElementById('title').innerHTML =
        state == 1 ? title : selection ? selection : 'typer.app'
}

function drawBorder() {
    let width = canvas.width,
        height = canvas.height,
        progress = (Date.now() - startTime) / (endTime - startTime)
    ctx.fillStyle = obfProgress % 1 == 0 ? mWhite : mGrey
    progress =
        (Math.floor(progress * 100) +
            1 -
            Math.pow(1 - ((progress * 100) % 1), 5)) /
        100
    switch (borderType) {
        case 0:
            ctx.fillRect(
                width / 2 - progress * width,
                0,
                progress * 2 * width,
                2
            ),
                ctx.fillRect(
                    width / 2 - progress * width,
                    height - 2,
                    progress * 2 * width,
                    2
                )
            progress > 0.5 &&
                (ctx.fillRect(0, 0, 2, (progress - 0.5) * height),
                    ctx.fillRect(
                        0,
                        height - (progress - 0.5) * height,
                        2,
                        (progress - 0.5) * height
                    ),
                    ctx.fillRect(width - 2, 0, 2, (progress - 0.5) * height),
                    ctx.fillRect(
                        width - 2,
                        height - (progress - 0.5) * height,
                        2,
                        (progress - 0.5) * height
                    ))
            break
        case 1:
            ctx.fillRect(0, 0, progress * width, 2),
                ctx.fillRect(
                    width - progress * width,
                    height - 2,
                    progress * width,
                    2
                ),
                ctx.fillRect(0, 0, 2, progress * height),
                ctx.fillRect(
                    width - 2,
                    height - progress * height,
                    2,
                    progress * height
                )
            break
        case 2:
            ctx.fillRect(
                width / 2 - (progress * width) / 2,
                0,
                progress * width,
                2
            ),
                ctx.fillRect(
                    width / 2 - (progress * width) / 2,
                    height - 2,
                    progress * width,
                    2
                ),
                ctx.fillRect(
                    0,
                    height / 2 - (progress * height) / 2,
                    2,
                    progress * height
                ),
                ctx.fillRect(
                    width - 2,
                    height / 2 - (progress * height) / 2,
                    2,
                    progress * height
                )
            break
        case 3:
            ctx.fillRect(0, 0, width * progress * 4, 2),
                ctx.fillRect(width - 2, 0, 2, height * (progress - 0.25) * 4),
                ctx.fillRect(
                    width - width * (progress - 0.5) * 4,
                    height - 2,
                    width * (progress - 0.5) * 4,
                    2
                ),
                ctx.fillRect(
                    0,
                    height - height * (progress - 0.75) * 4,
                    2,
                    height * (progress - 0.75) * 4
                )
    }
}

function wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms))
}

function playSFX(sfx) {
    let sfxClone = sfx.cloneNode()
    sfxClone.volume = volumeCFG
    sfxClone.play()
}
