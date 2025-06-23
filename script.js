let gameHistory = [];

const SUITS = ['spades', 'hearts', 'diamonds', 'clubs'];
const RANKS = ['ace', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'jack', 'queen', 'king'];

let deck = []; // The complete shuffled deck
let stockPile = [];
let wastePile = [];
let foundationPiles = {
    spades: [],
    hearts: [],
    diamonds: [],
    clubs: []
};
let tableauPiles = [[], [], [], [], [], [], []]; // 7 tableau piles

let moves = 0;
let score = 0;
let timerInterval;
let seconds = 0;
let isPaused = true; // Game starts paused

// --- DOM Elements ---
const stockElement = document.getElementById('stock');
const wasteElement = document.getElementById('waste');
const foundationElements = {
    spades: document.getElementById('spades'),
    hearts: document.getElementById('hearts'),
    diamonds: document.getElementById('diamonds'),
    clubs: document.getElementById('clubs')
};
const tableauElements = Array.from(document.querySelectorAll('#tab .pile')); // NodeList to Array

const timerSpan = document.querySelector('.timer span');
const movesSpan = document.querySelector('.move-count span');
const scoreSpan = document.querySelector('.score span');
const playPauseButton = document.getElementById('play-pause');
const playIcon = document.getElementById('play');
const pauseIcon = document.getElementById('pause');


// --- Card Object / Class (Optional but good practice) ---
class Card {
    // (Optional) You can add drawCard as a static method or move it outside the class if needed.

    constructor(suit, rank) {
        this.suit = suit; // e.g., 'spades'
        this.rank = rank; // e.g., 'ace', 'king', '2'
        this.value = RANKS.indexOf(rank) + 1; // 1 for Ace, 13 for King
        this.color = (suit === 'hearts' || suit === 'diamonds') ? 'red' : 'black';
        this.isFaceUp = false; // Initial state
        this.id = `${rank}_${suit}`; // Unique ID for DOM manipulation

        // Create the image element for the card
        this.element = document.createElement('img');
        this.element.classList.add('card');
        this.element.dataset.suit = suit;
        this.element.dataset.rank = rank;
        this.element.dataset.value = this.value;
        this.element.id = this.id; // Assign ID to the DOM element

        // Default to back image
        this.element.src = 'images/cards/back.png';
        this.element.alt = `${rank} of ${suit}`;

        // Add drag events
        this.element.draggable = true;
        this.element.addEventListener('dragstart', this.handleDragStart.bind(this));
        // Add click event for stock pile, or for flipping cards etc.
        this.element.addEventListener('click', this.handleClick.bind(this));
    }

    // Method to set card face up or down
    flip(faceUp) {
        this.isFaceUp = faceUp;
        if (this.isFaceUp) {
            this.element.src = `images/cards/${this.rank}_${this.suit}.png`;
        } else {
            this.element.src = 'images/cards/back.png';
        }
    }

    handleDragStart(event) {
        // Store information about the card being dragged and its origin
        event.dataTransfer.setData('text/plain', this.id);
        // You'll need to store more complex info, like if it's part of a stack
        //event.dataTransfer.setData('text/plain', JSON.stringify({ cardId: this.id, originPile: 'tableau', pileIndex: 0, cardIndex: 5 }));
        event.dataTransfer.effectAllowed = 'move';
    }

    handleClick(event) {
        // Logic for clicking a card (e.g., flipping stock, auto-moving to foundation)
        if (event.currentTarget.parentElement.id === 'stock') {
            dealFromStock();
        }
        // Add more click logic here (e.g., if double-clicked, try to move to foundation)
    }
}

function cloneGameState() {
    return {
        stockPile: [...stockPile],
        wastePile: [...wastePile],
        foundationPiles: {
            spades: [...foundationPiles.spades],
            hearts: [...foundationPiles.hearts],
            diamonds: [...foundationPiles.diamonds],
            clubs: [...foundationPiles.clubs],
        },
        tableauPiles: tableauPiles.map(pile => [...pile]),
        moves,
        score,
        seconds
    };
}


function drawCard(card, x, y) {
    const img = new window.Image();
    img.onload = function() {
        ctx.drawImage(img, x, y, 80, 120); // adjust size as needed
    };
    img.src = card.isFaceUp
        ? `images/cards/${card.rank}_${card.suit}.png`
        : 'images/cards/back.png';
}

function createDeck() {
    deck = [];
    for (const suit of SUITS) {
        for (const rank of RANKS) {
            deck.push(new Card(suit, rank));
        }
    }
}

function shuffleDeck() {
    for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]]; // ES6 swap
    }
}

function dealCards() {
    // Clear existing piles
    stockPile = [];
    wastePile = [];
    for (const pile in foundationPiles) foundationPiles[pile] = [];
    tableauPiles = [[], [], [], [], [], [], []];

    // Deal to tableau
    for (let i = 0; i < 7; i++) {
        for (let j = i; j < 7; j++) {
            const card = deck.pop();
            if (card) {
                tableauPiles[j].push(card);
                if (i === j) {
                    card.flip(true);
                }
            }
        }
    }

    stockPile = deck;

    renderGame();
}

function renderGame() {
    document.querySelectorAll('.pile img.card:not(#stock img.card)').forEach(img => img.remove());
    wasteElement.innerHTML = ''; // Clear waste
    Object.values(foundationElements).forEach(el => el.innerHTML = ''); // Clear foundations
    tableauElements.forEach(el => el.innerHTML = ''); // Clear tableau

    // Render Stock Pile
    if (stockPile.length > 0) {
        stockElement.querySelector('img.card').style.display = 'block'; // Show back card
    } else {
        stockElement.querySelector('img.card').style.display = 'none'; // Hide back card
    }

    if (wastePile.length > 0) {
        const topCard = wastePile[wastePile.length - 1];
        topCard.flip(true); 
        wasteElement.appendChild(topCard.element);
    }

    for (const suit in foundationPiles) {
    if (foundationPiles[suit].length > 0) {
        const topCard = foundationPiles[suit][foundationPiles[suit].length - 1];
        topCard.flip(true);

        // Reset style to align properly
        topCard.element.style.top = '0';
        topCard.element.style.left = '0';
        topCard.element.style.zIndex = '1';
        topCard.element.style.position = 'absolute'; // in case it was set differently before

        foundationElements[suit].appendChild(topCard.element);
    }
}


    // Render Tableau Piles
    tableauPiles.forEach((pile, pileIndex) => {
        pile.forEach((card, cardIndex) => {
            card.element.style.top = (cardIndex * 25) + 'px';
            card.element.style.zIndex = cardIndex;

            // If card is face down, ensure it uses back image
            if (!card.isFaceUp) {
                card.element.src = 'images/cards/back.png';
            }
            tableauElements[pileIndex].appendChild(card.element);
        });
    });

    updateScoreDisplay();
    updateMovesDisplay();
}

// --- Game Logic Functions (Placeholders - you'll expand these) ---

function dealFromStock() {
    if (stockPile.length > 0) {
        const card = stockPile.pop();
        card.flip(true);
        wastePile.push(card);
        incrementMoves();
    } else {
        // When stock is empty, move waste back to stock (reverse order)
        stockPile = wastePile.reverse();
        wastePile = [];
        stockPile.forEach(card => card.flip(false)); // Flip them face down
        incrementMoves();
    }
    renderGame();
}

// Function to check if a move is valid
function isValidTableauMove(draggedCards, targetPile) {
    if (draggedCards.length === 0) return false;
    const firstDraggedCard = draggedCards[0];
    if (targetPile.length === 0) return firstDraggedCard.rank === 'king';
    const topTargetCard = targetPile[targetPile.length - 1];
    if (!topTargetCard.isFaceUp) return false;
    const isOppositeColor = firstDraggedCard.color !== topTargetCard.color;
    const isOneRankLower = firstDraggedCard.value === topTargetCard.value - 1;
    return isOppositeColor && isOneRankLower;
}

// Function to check if a move is valid (e.g., tableau to foundation)
function isValidFoundationMove(draggedCard, targetFoundation) {
    
    if (targetFoundation.length === 0) {
        return draggedCard.rank === 'ace';
    } else {
        const topFoundationCard = targetFoundation[targetFoundation.length - 1];

        if (draggedCard.suit !== topFoundationCard.suit) {
            return false;
        }

        // Card must be one rank higher than the target foundation's top card
        const cardRanks = ['ace', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'jack', 'queen', 'king'];
        const draggedCardRankIndex = cardRanks.indexOf(draggedCard.rank);
        const topFoundationCardRankIndex = cardRanks.indexOf(topFoundationCard.rank);

        return draggedCardRankIndex === topFoundationCardRankIndex + 1;
    }
}

function findCardById(cardId) {
    // Search all piles
    const allCards = [
        ...stockPile,
        ...wastePile,
        ...Object.values(foundationPiles).flat(),
        ...tableauPiles.flat()
    ];
    return allCards.find(card => card.id === cardId);
}

gameHistory.push(cloneGameState());

function handleDrop(event) {
    event.preventDefault();
    const cardId = event.dataTransfer.getData('text/plain');;
    const draggedCard = findCardById(cardId);
    if (!draggedCard) {
        console.error("Dragged card not found:", cardId);
        return;
    }

    const targetPileElement = event.currentTarget;
    const targetPileId = targetPileElement.id; 

    // Check waste pile
    if (wastePile.some(card => card.id === cardId)) {
        originPile = wastePile;
        originIndex = wastePile.findIndex(card => card.id === cardId);
    }
    // Check tableau piles
    else {
        for (let i = 0; i < tableauPiles.length; i++) {
            const pile = tableauPiles[i];
            const foundIndex = pile.findIndex(card => card.id === cardId);
            if (foundIndex !== -1) {
                if (foundIndex === pile.length - 1 || pile[foundIndex].isFaceUp) {
                    originPile = pile;
                    originIndex = foundIndex;
                    break;
                }
            }
        }
    }

    if (!originPile) {
        console.error("Origin pile not found for card:", cardId);
        return;
    }

    if (['spades', 'hearts', 'diamonds', 'clubs'].includes(targetPileId)) {
    const targetFoundation = foundationPiles[targetPileId];

        if (isValidFoundationMove(draggedCard, targetFoundation)) {
        if (originPile === wastePile) {
            wastePile = wastePile.filter(c => c.id !== cardId);
        } else if (tableauPiles.includes(originPile)) {
            originPile.splice(originIndex);
            if (originPile.length > 0 && !originPile[originPile.length - 1].isFaceUp) {
                originPile[originPile.length - 1].flip(true);
            }
        }

        targetFoundation.push(draggedCard);
        incrementMoves();
    } else {
        console.log("Invalid move to foundation.");
    }
} else if (targetPileId.startsWith('tab-pile-')) {
    const tableauIndex = parseInt(targetPileId.split('-')[2]);
    const targetTableauPile = tableauPiles[tableauIndex];

    const cardsToMove = originPile.slice(originIndex);

    // Use the global function here!
    if (isValidTableauMove(cardsToMove, targetTableauPile)) {
        if (originPile === wastePile) {
            wastePile = wastePile.filter(c => c.id !== cardId);
        } else if (tableauPiles.includes(originPile)) {
            originPile.splice(originIndex);
            // If the card below the moved card (in tableau) is face down, flip it up
            if (originPile.length > 0 && !originPile[originPile.length - 1].isFaceUp) {
                originPile[originPile.length - 1].flip(true);
            }
        }

        // Add to destination
        targetTableauPile.push(...cardsToMove); // Add the entire stack
        incrementMoves();
    } else {
        console.log("Invalid move to tableau.");
    }
} else {
    console.log("Invalid drop target or unhandled pile type:", targetPileId);
    }

    renderGame();
}

gameHistory.push(cloneGameState());

function resetGame() {
    gameHistory = [];
    createDeck();
    shuffleDeck();
    dealCards();
    moves = 0;
    score = 0;
    seconds = 0;
    renderGame();
}
document.getElementById('new-game-btn').addEventListener('click', resetGame);

function updateMovesDisplay() {
    movesSpan.textContent = moves;
}

function incrementMoves() {
    moves++;
    updateMovesDisplay();
}

function updateScoreDisplay() {
    scoreSpan.textContent = score;
}

function addScore(points) {
    score += points;
    updateScoreDisplay();
}

function startTimer() {
    if (timerInterval) clearInterval(timerInterval); // Clear any existing timer
    isPaused = false;
    togglePlayPauseIcons();
    timerInterval = setInterval(() => {
        seconds++;
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = seconds % 60;
        timerSpan.textContent =
            `${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`;
    }, 1000);
}

function pauseTimer() {
    clearInterval(timerInterval);
    isPaused = true;
    togglePlayPauseIcons();
}

function togglePlayPauseIcons() {
    if (isPaused) {
        playIcon.style.display = 'inline';
        pauseIcon.style.display = 'none';
    } else {
        playIcon.style.display = 'none';
        pauseIcon.style.display = 'inline';
    }
}

// --- Event Listeners ---

playPauseButton.addEventListener('click', () => {
    if (isPaused) {
        startTimer();
    } else {
        pauseTimer();
    }
});

// Event listeners for dropping on piles
tableauElements.forEach((pile, idx) => {
    pile.addEventListener('dragover', (event) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
    });
    pile.addEventListener('drop', handleDrop);
});

Object.values(foundationElements).forEach(pile => {
    pile.addEventListener('dragover', (event) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
    });
    pile.addEventListener('drop', handleDrop);
});

// Initial stock click listener (for dealing from stock)
stockElement.addEventListener('click', dealFromStock);


// Game Initialization
function initGame() {
    createDeck();
    shuffleDeck();
    dealCards();
    startTimer();
}

function renderUpdate() {
    updateScoreDisplay();
    updateMovesDisplay();
    updateTimerDisplay();
}

document.addEventListener('DOMContentLoaded', initGame);
