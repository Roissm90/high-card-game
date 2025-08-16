// ========================
// CONFIGURACIÓN
// ========================
const SUITS = ["hearts", "spades", "clubs", "diamonds"];
const SUIT_SYMBOL = {
  hearts: "♥",
  spades: "♠",
  clubs: "♣",
  diamonds: "♦",
};
const RANKS = [
  { label: "2", value: 2 },
  { label: "3", value: 3 },
  { label: "4", value: 4 },
  { label: "5", value: 5 },
  { label: "6", value: 6 },
  { label: "7", value: 7 },
  { label: "8", value: 8 },
  { label: "9", value: 9 },
  { label: "10", value: 10 },
  { label: "J", value: 11 },
  { label: "Q", value: 12 },
  { label: "K", value: 13 },
  { label: "A", value: 14 }, // As alta
];

// Estado
let playerSuit = null;
let aiSuit = null;
let playerHand = [];
let aiHand = [];
let playerDuels = 0;
let aiDuels = 0;
let roundsPlayer = 0;
let roundsAI = 0;
let roundActive = false;

// ========================
// UTILIDADES
// ========================

function randomOf(array) {
  return array[Math.floor(Math.random() * array.length)];
}

function deckForSuit(suit) {
  return RANKS.map((r) => ({
    rank: r.label,
    value: r.value,
    suit,
    id: `${suit}-${r.label}-${Math.random().toString(36).slice(2, 7)}`,
  }));
}

function drawNCards(deck, n = 3) {
  const pool = [...deck];
  const out = [];
  for (let i = 0; i < n; i++) {
    const idx = Math.floor(Math.random() * pool.length);
    out.push(pool.splice(idx, 1)[0]);
  }
  return out;
}

function resetDuels() {
  playerDuels = 0;
  aiDuels = 0;
  $("#duels-player").text(playerDuels);
  $("#duels-ai").text(aiDuels);
  //$("#result").text("—");
  $("#player-play").empty();
  $("#ai-play").empty();
}

function updateRounds() {
  console.log("rondas player: " + roundsPlayer);
  console.log("rondas AI: " + roundsAI);
  $("#rounds-player").text(roundsPlayer);
  $("#rounds-ai").text(roundsAI);
}

// ========================
// RENDER
// ========================
function cardHTML(card, faceUpInitially = false, clickable = false) {
  // Estructura flip
  const $card = $(`
    <div class="card ${card.suit}${
    faceUpInitially ? " flipped" : ""
  }" data-id="${card.id}">
      <div class="card-inner">
        <div class="face back"></div>
        <div class="face front">
          <div class="content">
            <div class="rank">${card.rank}</div>
            <div class="suit top-left">${SUIT_SYMBOL[card.suit]}</div>
            <div class="suit top-right">${SUIT_SYMBOL[card.suit]}</div>
            <div class="suit bottom-left">${SUIT_SYMBOL[card.suit]}</div>
            <div class="suit bottom-right">${SUIT_SYMBOL[card.suit]}</div>
          </div>
        </div>
      </div>
    </div>
  `);
  if (!clickable) $card.addClass("disabled");
  return $card;
}

function renderHands({ revealPlayerAfter = 500 } = {}) {
  // Mano jugador
  const $phand = $("#player-hand").empty();
  playerHand.forEach((card) => {
    const $c = cardHTML(card, false, true);
    $phand.append($c);
    // flip automático tras 0.5s
    setTimeout(() => $c.addClass("flipped"), revealPlayerAfter);
  });

  // Mano IA (siempre boca abajo al inicio)
  const $aihand = $("#ai-hand").empty();
  aiHand.forEach((card) => {
    const $c = cardHTML(card, false, false);
    $aihand.append($c);
  });
}

function renderPlayed(playerCard, aiCard) {
  const pc = cardHTML(playerCard, true, false).addClass("disabled");
  const ac = cardHTML(aiCard, true, false).addClass("disabled");
  $("#player-play").empty().append(pc);
  $("#ai-play").empty();
  setTimeout(() => {
    $("#ai-play").empty().append(ac);
  }, 500);
}

// ========================
// LÓGICA DE JUEGO
// ========================
function chooseAISuit() {
  const remaining = SUITS.filter((s) => s !== playerSuit);
  aiSuit = randomOf(remaining);
  $("#ai-suit-label")
    .removeClass(SUITS.join(" "))
    .addClass(aiSuit)
    .text(SUIT_SYMBOL[aiSuit]);
}

function dealHands() {
  const pDeck = deckForSuit(playerSuit);
  const aDeck = deckForSuit(aiSuit);
  playerHand = drawNCards(pDeck, 3);
  aiHand = drawNCards(aDeck, 3);
  resetDuels();
  renderHands();
  roundActive = true;
  $("#btn-new-round").prop("disabled", true);
  $("#btn-change-suit").prop("disabled", true);
  $("#btn-new-round").click(updateRounds());
  $("#tn-change-suit").click(updateRounds());
}

function compareCards(pc, ac) {
  if (pc.value > ac.value) return "player";
  if (pc.value < ac.value) return "ai";
  return "tie";
}

function handleEndOfRound() {
  roundActive = false;
  $("#result").text("");
  setTimeout(() => {
    if (playerDuels > aiDuels) {
      roundsPlayer++;
      updateRounds();
      $("#result").text("Ronda para el Jugador");
    } else if (aiDuels > playerDuels) {
      roundsAI++;
      updateRounds();
      $("#result").text("Ronda para la Máquina");
    } else {
      $("#result").text("Ronda empatada");
    }
  }, 1500);

  $("#btn-new-round").prop("disabled", false);
  $("#btn-change-suit").prop("disabled", false);
}

function playTrick(playerCardId) {
  if (!roundActive) return;

  // 1) Tomar carta jugador seleccionada
  const pIdx = playerHand.findIndex((c) => c.id === playerCardId);
  if (pIdx === -1) return; // ya jugada
  const pCard = playerHand.splice(pIdx, 1)[0];
  //$(`#player-hand .card[data-id="${pCard.id}"]`).removeClass("flipped");
  // 2) IA elige una al azar de su mano
  const aiIdx = Math.floor(Math.random() * aiHand.length);
  const aCard = aiHand.splice(aiIdx, 1)[0];
  setTimeout(() => {
    $(`#ai-hand .card[data-id="${aCard.id}"]`).addClass("flipped");
  }, 500);

  // 3) Pintar en el centro (flip visible)
  renderPlayed(pCard, aCard);

  // 4) Resultado del duelo
  const winner = compareCards(pCard, aCard);
  $("#result").text("");
  setTimeout(() => {
    if (winner === "player") {
      playerDuels++;
      $("#duels-player").text(playerDuels);
      $("#duels-ai").text(aiDuels);
      $("#result").text("Gana el Jugador");
    } else if (winner === "ai") {
      aiDuels++;
      $("#duels-player").text(playerDuels);
      $("#duels-ai").text(aiDuels);
      $("#result").text("Gana la Máquina");
    } else {
      $("#result").text("Empate");
      $("#duels-player").text(playerDuels);
      $("#duels-ai").text(aiDuels);
    }
  }, 1500);

  // 5) Desactivar la carta clicada en la mano del jugador
  $(`#player-hand .card[data-id="${pCard.id}"]`).addClass("disabled");

  // 6) Si no quedan cartas → fin de ronda
  if (playerHand.length === 0 && aiHand.length === 0) {
    handleEndOfRound();
  }
}

// ========================
// EVENTOS UI
// ========================
$(function () {
  // Elegir palo jugador
  $(".suit-btn").on("click", function (e) {
    e.preventDefault();
    if (roundActive) return;

    playerSuit = $(this).data("suit");
    chooseAISuit();
    dealHands();
  });

  // Cambiar palo (permite re-seleccionar)
  $("#btn-change-suit").on("click", function (e) {
    $("#result").text("");
    e.preventDefault();
    if (roundActive) return;
    // Reset de etiquetas
    $("#ai-suit-label").text("—");
    playerSuit = null;
    aiSuit = null;
    $("#player-hand").empty();
    $("#ai-hand").empty();
    resetDuels();
    //$("#result").text("—");
  });

  // Nueva ronda (con los mismos palos)
  $("#btn-new-round").on("click", function (e) {
    $("#result").text("");
    e.preventDefault();
    if (!playerSuit || !aiSuit) return;
    dealHands();
  });

  // Click en carta del jugador
  $("#player-hand").on("click", ".card", function (e) {
    e.preventDefault();
    if (!roundActive) return;
    const $card = $(this);
    if ($card.hasClass("disabled")) return;
    const id = $card.data("id");
    playTrick(id);
  });

  // (Opcional) Evitar zoom accidental al pulsar repetido en botones
  $("button").on("click", function (e) {
    e.preventDefault();
  });
});
