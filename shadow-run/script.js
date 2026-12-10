
const player = document.getElementById("player");
const obstacle = document.getElementById("obstacle");
const coin = document.getElementById("coin");

const score = document.getElementById("score");
const record = document.getElementById("record");

const startScreen = document.getElementById("startScreen");
const gameOver = document.getElementById("gameOver");
const finalScore = document.getElementById("finalScore");

const startButton = document.getElementById("startButton");
const restartButton = document.getElementById("restartButton");
const jumpButton = document.getElementById("jumpButton");

let pulando = false;
let jogando = false;

let obstaclePosition = 600;
let coinPosition = 850;

let moedas = 0;
let velocidade = 5;

let jogo;
let movimentoMoeda;

let recorde = Number(localStorage.getItem("shadowRunRecorde")) || 0;

record.textContent = "Recorde: " + recorde;

function iniciarJogo() {
    if (jogando) return;

    jogando = true;
    pulando = false;

    moedas = 0;
    velocidade = 5;

    obstaclePosition = 600;
    coinPosition = 850;

    player.style.bottom = "0px";
    obstacle.style.left = "600px";
    coin.style.left = "850px";

    score.textContent = "Moedas: 0";
    record.textContent = "Recorde: " + recorde;

    startScreen.style.display = "none";
    gameOver.style.display = "none";

    jogo = setInterval(moverObstaculo, 20);
    movimentoMoeda = setInterval(moverMoeda, 20);
}

// FUNÇÃO DE PULAR
function pular() {
    if (!jogando || pulando) return;

    pulando = true;
    player.style.bottom = "100px";

    setTimeout(function() {
        if (!jogando) return;

        player.style.bottom = "0px";
        pulando = false;
    }, 500);
}

// PULAR PELO TECLADO
document.addEventListener("keydown", function(event) {
    if (event.code === "Space") {
        event.preventDefault();
        pular();
    }
});

// PULAR PELO BOTÃO
jumpButton.addEventListener("click", pular);

function moverObstaculo() {
    if (!jogando) return;

    obstaclePosition -= velocidade;
    obstacle.style.left = obstaclePosition + "px";

    if (obstaclePosition < -35) {
        obstaclePosition = 600;
    }

    verificarColisao();
}

function moverMoeda() {
    if (!jogando) return;

    coinPosition -= velocidade;
    coin.style.left = coinPosition + "px";

    if (coinPosition < -20) {
        coinPosition = 850;
    }

    verificarMoeda();
}

function verificarColisao() {
    const p = player.getBoundingClientRect();
    const o = obstacle.getBoundingClientRect();

    if (
        p.right > o.left &&
        p.left < o.right &&
        p.bottom > o.top &&
        p.top < o.bottom
    ) {
        terminarJogo();
    }
}

function verificarMoeda() {
    const p = player.getBoundingClientRect();
    const c = coin.getBoundingClientRect();

    if (
        p.right > c.left &&
        p.left < c.right &&
        p.bottom > c.top &&
        p.top < c.bottom
    ) {
        moedas++;

        score.textContent = "Moedas: " + moedas;

        if (moedas % 5 === 0 && velocidade < 10) {
            velocidade++;
        }

        if (moedas > recorde) {
            recorde = moedas;

            localStorage.setItem("shadowRunRecorde", recorde);

            record.textContent = "Recorde: " + recorde;
        }

        coinPosition = 850;
    }
}

function terminarJogo() {
    jogando = false;

    clearInterval(jogo);
    clearInterval(movimentoMoeda);

    finalScore.textContent = "Moedas: " + moedas;

    gameOver.style.display = "flex";
}

function reiniciar() {
    clearInterval(jogo);
    clearInterval(movimentoMoeda);

    jogando = false;

    iniciarJogo();
}

startButton.addEventListener("click", iniciarJogo);
restartButton.addEventListener("click", reiniciar);
