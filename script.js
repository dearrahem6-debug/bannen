const COLORS = ['red', 'blue', 'green', 'yellow'];
const VALUES = ['0', '1', '1', '2', '2', '3', '3', '4', '4', '5', '5', '6', '6', '7', '7', '8', '8', '9', '9', 'skip', 'skip', 'reverse', 'reverse', '+2', '+2'];
const WILDS = ['wild', 'wild', 'wild', 'wild', '+4', '+4', '+4', '+4'];

let deck = [];
let discardPile = [];
let players = [[], [], [], []]; // 0 is bot, 0 is human? Wait, 0 is human, 1-3 bots.
let currentPlayer = 0;
let direction = 1;
let currentColor = ''; // Needed for wild cards
let gameActive = false;

// DOM Elements
const handEls = [
    document.getElementById('hand-0'),
    document.getElementById('hand-1'),
    document.getElementById('hand-2'),
    document.getElementById('hand-3')
];
const countEls = [
    null,
    document.getElementById('count-1'),
    document.getElementById('count-2'),
    document.getElementById('count-3')
];
const playerAreaEls = [
    document.getElementById('player-0'),
    document.getElementById('player-1'),
    document.getElementById('player-2'),
    document.getElementById('player-3')
];
const discardPileEl = document.getElementById('discard-pile');
const turnIndicator = document.getElementById('turn-indicator');
const directionIndicator = document.getElementById('direction-indicator');
const colorPickerOverlay = document.getElementById('color-picker-overlay');
const gameOverOverlay = document.getElementById('game-over-overlay');
const winnerText = document.getElementById('winner-text');
const toastEl = document.getElementById('toast-message');

function initGame() {
    deck = [];
    discardPile = [];
    players = [[], [], [], []];
    currentPlayer = 0;
    direction = 1;
    currentColor = '';
    gameActive = true;
    
    colorPickerOverlay.classList.add('hidden');
    gameOverOverlay.classList.add('hidden');
    directionIndicator.classList.remove('reverse');

    createDeck();
    shuffleDeck();
    dealCards();

    // Setup initial discard pile
    let topCard = deck.pop();
    while(topCard.color === 'wild') {
        // don't start with a wild card to make it easy
        deck.push(topCard);
        shuffleDeck();
        topCard = deck.pop();
    }
    discardPile.push(topCard);
    currentColor = topCard.color;

    updateUI();
    updateTurnUI();

    if(currentPlayer !== 0) {
        setTimeout(playBotTurn, 1500);
    }
}

function createDeck() {
    for (let c of COLORS) {
        for (let v of VALUES) {
            deck.push({ color: c, value: v });
        }
    }
    for (let w of WILDS) {
        deck.push({ color: 'wild', value: w });
    }
}

function shuffleDeck() {
    for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
    }
}

function dealCards() {
    for (let i = 0; i < 7; i++) {
        for (let p = 0; p < 4; p++) {
            players[p].push(deck.pop());
        }
    }
}

// Generate the HTML for a card
function renderCard(card, isHidden = false) {
    if (isHidden) {
        return `
            <div class="card back">
                <div class="card-inner">
                    <span class="uno-logo">UNO</span>
                </div>
            </div>
        `;
    }

    let innerHtml = '';
    let displayValue = card.value;
    
    // Convert special values to symbols
    if (card.value === 'skip') displayValue = '⊘';
    if (card.value === 'reverse') displayValue = '⇄';
    if (card.value === '+2') displayValue = '+2';
    if (card.value === 'wild') displayValue = '🌈';
    if (card.value === '+4') displayValue = '+4';

    innerHtml = `
        <div class="card-inner">
            <span class="card-corner corner-top-left">${displayValue}</span>
            <span class="card-value">${displayValue}</span>
            <span class="card-corner corner-bottom-right">${displayValue}</span>
        </div>
    `;

    return `<div class="card ${card.color}">${innerHtml}</div>`;
}

function updateUI() {
    // Human Hand
    handEls[0].innerHTML = '';
    players[0].forEach((card, index) => {
        const cardEl = document.createElement('div');
        cardEl.className = 'card-wrapper'; // A wrapper to hook events on
        cardEl.innerHTML = renderCard(card);
        cardEl.children[0].onclick = () => playHumanCard(index);
        handEls[0].appendChild(cardEl.children[0]);
    });

    // Bots Hand
    for (let i = 1; i < 4; i++) {
        handEls[i].innerHTML = '';
        players[i].forEach(() => {
            handEls[i].insertAdjacentHTML('beforeend', renderCard(null, true));
        });
        countEls[i].innerText = `${players[i].length} Cards`;
    }

    // Discard Pile
    const topCard = discardPile[discardPile.length - 1];
    discardPileEl.innerHTML = renderCard(topCard);

    // Color tinting if the current is wild
    if(topCard.color === 'wild') {
        discardPileEl.children[0].style.boxShadow = `0 0 20px var(--${currentColor})`;
        discardPileEl.children[0].style.border = `4px solid var(--${currentColor})`;
    }
}

function updateTurnUI() {
    playerAreaEls.forEach(el => el.classList.remove('active-turn'));
    playerAreaEls[currentPlayer].classList.add('active-turn');

    if (currentPlayer === 0) {
        turnIndicator.innerText = "Your Turn!";
        turnIndicator.style.color = "var(--green)";
    } else {
        turnIndicator.innerText = `Bot ${currentPlayer}'s Turn`;
        turnIndicator.style.color = "white";
    }

    if (direction === -1) {
        directionIndicator.classList.add('reverse');
    } else {
        directionIndicator.classList.remove('reverse');
    }
}

function showToast(msg) {
    toastEl.innerText = msg;
    toastEl.classList.remove('hidden');
    setTimeout(() => {
        toastEl.classList.add('hidden');
    }, 2000);
}

function isValidPlay(card) {
    const topCard = discardPile[discardPile.length - 1];
    return card.color === 'wild' || card.color === currentColor || card.value === topCard.value;
}

function drawCard(playerIndex, count = 1) {
    for (let i = 0; i < count; i++) {
        if (deck.length === 0) {
            // reshuffle discard pile (leaving top card) into deck
            const topCard = discardPile.pop();
            deck = [...discardPile];
            shuffleDeck();
            discardPile = [topCard];
        }
        if(deck.length > 0) {
             players[playerIndex].push(deck.pop());
        }
    }
    updateUI();
}

function drawCardByHuman() {
    if (currentPlayer !== 0 || !gameActive) return;
    
    // Check if human HAS a valid card. If so, they theoretically CAN play it, but we allow drawing anyway.
    drawCard(0, 1);
    
    // After drawing, we should strictly check if the drawn card is playable. 
    // To simplify: Just pass the turn 
    nextTurn();
}

function playHumanCard(index) {
    if (currentPlayer !== 0 || !gameActive) return;

    const card = players[0][index];
    if (isValidPlay(card)) {
        players[0].splice(index, 1);
        playCard(card);
    } else {
        showToast("Invalid Move!");
    }
}

let pendingDrawCount = 0;

function playCard(card) {
    discardPile.push(card);
    currentColor = card.color;
    updateUI();

    if (players[currentPlayer].length === 1) {
        showToast(`Uno! (${currentPlayer === 0 ? "You" : "Bot " + currentPlayer})`);
    }

    if (players[currentPlayer].length === 0) {
        endGame(currentPlayer);
        return;
    }

    // Apply card effects
    if (card.color === 'wild') {
        if (currentPlayer === 0) {
            colorPickerOverlay.classList.remove('hidden');
            if (card.value === '+4') {
                pendingDrawCount = 4;
            }
            return; // Wait for human color choice
        } else {
            // AI Wild Color Choice: most common color in hand
            const colCounts = { red: 0, blue: 0, green: 0, yellow: 0 };
            players[currentPlayer].forEach(c => {
                if (c.color !== 'wild') colCounts[c.color]++;
            });
            currentColor = Object.keys(colCounts).reduce((a, b) => colCounts[a] > colCounts[b] ? a : b);
            updateUI(); // Reflect wild color choice on discard pile
            showToast(`Bot ${currentPlayer} chose ${currentColor}`);
            
            if (card.value === '+4') {
                pendingDrawCount = 4;
            }
        }
    }

    if (card.value === 'skip') {
        advanceTurn(); // skips next player
    } else if (card.value === 'reverse') {
        direction *= -1;
        // In 2 player, reverse acts as a skip. In 4 player, it just reverses.
        updateTurnUI();
    } else if (card.value === '+2') {
        pendingDrawCount = 2;
    }

    if(pendingDrawCount > 0 && card.color !== 'wild') {
       applyPenaltiesAndNext();
    } else if (card.color !== 'wild'){
       nextTurn();
    } else if(card.color === 'wild' && currentPlayer !== 0) {
       if(pendingDrawCount > 0) {
          applyPenaltiesAndNext();
       } else {
          nextTurn();
       }
    }
}

function applyPenaltiesAndNext() {
    advanceTurn(false); // Move to next player target for penalty
    drawCard(currentPlayer, pendingDrawCount);
    showToast(`${currentPlayer === 0 ? 'You' : 'Bot '+currentPlayer} draw ${pendingDrawCount}!`);
    pendingDrawCount = 0;
    setTimeout(nextTurn, 1000); // And their turn is skipped
}


function chooseColor(color) {
    currentColor = color;
    colorPickerOverlay.classList.add('hidden');
    updateUI(); // Update glow
    
    if (pendingDrawCount > 0) {
        applyPenaltiesAndNext();
    } else {
        nextTurn();
    }
}

function advanceTurn(updateTarget = true) {
    currentPlayer = (currentPlayer + direction + 4) % 4;
    // When updateTarget is false, we are just pointing to the victim of +2 / +4, we don't trigger their bot behavior yet
    if(updateTarget) {
       updateTurnUI();
    }
}

function nextTurn() {
    if (!gameActive) return;
    
    advanceTurn(true);

    if (currentPlayer !== 0) {
        setTimeout(playBotTurn, 1000 + Math.random() * 1000); // 1-2s delay
    }
}

function playBotTurn() {
    if (!gameActive || currentPlayer === 0) return;

    const hand = players[currentPlayer];
    let cardToPlay = null;
    let cardIndex = -1;

    // First try to find a matching color or value (non-wild)
    for (let i = 0; i < hand.length; i++) {
        if (hand[i].color !== 'wild' && isValidPlay(hand[i])) {
            cardToPlay = hand[i];
            cardIndex = i;
            break;
        }
    }

    // If no normal card works, use a wild card
    if (!cardToPlay) {
        for (let i = 0; i < hand.length; i++) {
            if (hand[i].color === 'wild') {
                cardToPlay = hand[i];
                cardIndex = i;
                break;
            }
        }
    }

    if (cardToPlay) {
        players[currentPlayer].splice(cardIndex, 1);
        playCard(cardToPlay);
    } else {
        // No valid cards, draw 1
        drawCard(currentPlayer, 1);
        
        // Bot plays drawn card if valid? UNO rules: if drawn card is valid, you can play it immediately.
        // let's simplify: bot just draws and ends turn.
        showToast(`Bot ${currentPlayer} drew a card.`);
        nextTurn();
    }
}

function endGame(winnerIndex) {
    gameActive = false;
    winnerText.innerText = winnerIndex === 0 ? "You Win! 🎉" : `Bot ${winnerIndex} Wins! 😭`;
    gameOverOverlay.classList.remove('hidden');
}

// Start immediately loading
window.addEventListener('DOMContentLoaded', () => {
   initGame();
});

// For starting from UI
function startGame() {
    initGame();
}
