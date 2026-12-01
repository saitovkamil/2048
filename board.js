const board = document.querySelector("#board");
const size = 4;
const values = Array(size * size).fill(0);
const scoreDisplay = document.querySelector("#score");
const undoButton = document.querySelector("#undo");
const newGameButton = document.querySelector("#new-game");
const restartButton = document.querySelector("#restart");
const gameActions = document.querySelector("#game-actions");
const gameOverPanel = document.querySelector("#game-over");
const finalScore = document.querySelector("#final-score");
const recordForm = document.querySelector("#record-form");
const playerName = document.querySelector("#player-name");
const recordSavedMessage = document.querySelector("#record-saved");
const recordsBody = document.querySelector("#records-body");
const storageWarning = document.querySelector("#storage-warning");
const storageKey = "2048-save-v1";

let score = 0;
let isMoving = false;
let previous = null;
let gameOver = false;
let recordSaved = false;
let records = [];

function spawnTiles(amount) {
  const emptyPositions = [];
  const spawned = [];

  values.forEach((value, index) => {
    if (value === 0) emptyPositions.push(index);
  });

  for (let count = 0; count < amount && emptyPositions.length; count++) {
    const choice = Math.floor(Math.random() * emptyPositions.length);
    const [position] = emptyPositions.splice(choice, 1);
    values[position] = Math.random() < 0.9 ? 2 : 4;
    spawned.push(position);
  }

  return spawned;
}

const cells = values.map(() => {
  const cell = document.createElement("div");
  cell.className = "cell";
  board.append(cell);
  return cell;
});

function updateInterface() {
  undoButton.disabled = isMoving || gameOver || !previous;
  newGameButton.disabled = isMoving;
  restartButton.disabled = isMoving;
  gameActions.hidden = gameOver;
  gameOverPanel.hidden = !gameOver;
  finalScore.textContent = score;
  recordForm.hidden = !gameOver || recordSaved;
  recordSavedMessage.hidden = !gameOver || !recordSaved;
}

function render() {
  values.forEach((value, index) => {
    cells[index].textContent = value || "";

    if (value) cells[index].dataset.value = value;
    else delete cells[index].dataset.value;
  });

  scoreDisplay.textContent = score;
  updateInterface();
}

function getIndex(line, position, direction) {
  switch (direction) {
    case "left":
      return line * size + position;
    case "right":
      return line * size + (size - 1 - position);
    case "up":
      return position * size + line;
    case "down":
      return (size - 1 - position) * size + line;
  }
}

function canMove() {
  if (values.includes(0)) return true;

  for (let row = 0; row < size; row++) {
    for (let column = 0; column < size; column++) {
      const index = row * size + column;
      if (column < size - 1 && values[index] === values[index + 1]) return true;
      if (row < size - 1 && values[index] === values[index + size]) return true;
    }
  }

  return false;
}

function snapshot() {
  return { values: [...values], score };
}

function saveState() {
  try {
    localStorage.setItem(storageKey, JSON.stringify({
      party: { ...snapshot(), previous, recordSaved },
      records
    }));
    storageWarning.hidden = true;
    return true;
  } catch {
    storageWarning.hidden = false;
    return false;
  }
}

function validSnapshot(state) {
  return state && Array.isArray(state.values) && state.values.length === size * size &&
    state.values.every(value => Number.isSafeInteger(value) && value >= 0 &&
      (value === 0 || (value >= 2 && Number.isInteger(Math.log2(value))))) &&
    state.values.some(value => value > 0) &&
    Number.isSafeInteger(state.score) && state.score >= 0;
}

function loadState() {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey));
    if (!stored) return false;

    if (Array.isArray(stored.records)) {
      records = stored.records.filter(record => record &&
        typeof record.name === "string" && Number.isSafeInteger(record.score) &&
        record.score >= 0 && typeof record.date === "string" &&
        Number.isFinite(Date.parse(record.date)));
    }

    if (!validSnapshot(stored.party)) return false;

    values.splice(0, values.length, ...stored.party.values);
    score = stored.party.score;
    gameOver = !canMove();
    previous = !gameOver && validSnapshot(stored.party.previous) ? stored.party.previous : null;
    recordSaved = gameOver && stored.party.recordSaved === true;
    return true;
  } catch {
    return false;
  }
}

function renderRecords() {
  recordsBody.replaceChildren();
  const top = [...records].sort((a, b) => b.score - a.score || Date.parse(a.date) - Date.parse(b.date)).slice(0, 10);

  if (!top.length) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 4;
    cell.textContent = "Пока нет рекордов";
    row.append(cell);
    recordsBody.append(row);
    return;
  }

  top.forEach((record, index) => {
    const row = document.createElement("tr");
    [index + 1, record.name, record.score, new Date(record.date).toLocaleDateString("ru-RU")].forEach(value => {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.append(cell);
    });
    recordsBody.append(row);
  });
}

function cancelTileAnimations() {
  cells.forEach(cell => {
    cell.getAnimations().forEach(animation => animation.cancel());
  });
}

function newGame() {
  if (isMoving) return;

  cancelTileAnimations();
  values.fill(0);
  score = 0;
  previous = null;
  gameOver = false;
  recordSaved = false;
  playerName.value = "";
  const spawned = spawnTiles(1 + Math.floor(Math.random() * 3));
  render();
  animateTiles([], spawned);
  saveState();
}

function undo() {
  if (isMoving || gameOver || !previous) return;

  cancelTileAnimations();
  values.splice(0, values.length, ...previous.values);
  score = previous.score;
  previous = null;
  render();
  saveState();
}

recordForm.addEventListener("submit", event => {
  event.preventDefault();
  if (!gameOver || recordSaved || isMoving) return;

  const name = playerName.value.trim();
  if (!name) {
    playerName.focus();
    return;
  }

  records.push({ name, score, date: new Date().toISOString() });
  recordSaved = true;
  if (!saveState()) {
    records.pop();
    recordSaved = false;
    updateInterface();
    return;
  }
  renderRecords();
  updateInterface();
});

async function animateMovement(paths) {
  cancelTileAnimations();

  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const boardRect = board.getBoundingClientRect();

  const ghosts = paths.map(({ from, to }) => {
    const start = cells[from].getBoundingClientRect();
    const end = cells[to].getBoundingClientRect();

    const ghost = cells[from].cloneNode(true);
    ghost.classList.add("tile-ghost");
    ghost.setAttribute("aria-hidden", "true");

    Object.assign(ghost.style, {
      left: start.left - boardRect.left + "px",
      top: start.top - boardRect.top + "px",
      width: start.width + "px",
      height: start.height + "px"
    });

    board.append(ghost);

    return {
      ghost,
      x: end.left - start.left,
      y: end.top - start.top
    };
  });

  board.classList.add("is-moving");

  try {
    await Promise.all(ghosts.map(({ ghost, x, y }) => {
      return ghost.animate([
        { transform: "translate(0, 0)" },
        { transform: `translate(${x}px, ${y}px)` }
      ], {
        duration: 120,
        easing: "ease-out",
        fill: "forwards"
      }).finished.catch(() => {});
    }));
  } finally {
    ghosts.forEach(({ ghost }) => ghost.remove());
    board.classList.remove("is-moving");
  }
}

function animateTiles(merged, spawned) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  merged.forEach(index => {
    cells[index].animate([
      { transform: "scale(1)" },
      { transform: "scale(1.12)" },
      { transform: "scale(1)" }
    ], {
      duration: 140,
      easing: "ease-out"
    });
  });

  spawned.forEach(index => {
    cells[index].animate([
      { transform: "scale(0.55)", opacity: 0 },
      { transform: "scale(1)", opacity: 1 }
    ], {
      duration: 140,
      easing: "ease-out"
    });
  });
}

async function move(direction) {
  if (isMoving || gameOver) return;

  const next = Array(size * size).fill(0);
  const paths = [];
  const merged = [];
  let gained = 0;

  for (let line = 0; line < size; line++) {
    const indexes = Array.from(
      { length: size },
      (_, position) => getIndex(line, position, direction)
    );
    const packed = [];

    for (const index of indexes) {
      if (!values[index]) continue;

      const tile = {
        value: values[index],
        sources: [index]
      };

      while (packed.at(-1)?.value === tile.value) {
        const previousTile = packed.pop();
        tile.value += previousTile.value;
        tile.sources.push(...previousTile.sources);
        gained += tile.value;
      }

      packed.push(tile);
    }

    packed.forEach((tile, position) => {
      const target = indexes[position];
      next[target] = tile.value;
      tile.sources.forEach(from => {
        paths.push({ from, to: target });
      });
      if (tile.sources.length > 1) merged.push(target);
    });
  }

  if (next.every((value, index) => value === values[index])) {
    if (!canMove()) {
      gameOver = true;
      previous = null;
      render();
      saveState();
    }
    return;
  }

  isMoving = true;
  updateInterface();

  try {
    await animateMovement(paths);

    previous = snapshot();
    values.splice(0, values.length, ...next);
    score += gained;
    const spawned = spawnTiles(1 + Math.floor(Math.random() * 2));

    gameOver = !canMove();
    if (gameOver) previous = null;
    render();
    saveState();
    animateTiles(merged, spawned);
  } finally {
    isMoving = false;
    updateInterface();
  }
}

const directions = {
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowUp: "up",
  ArrowDown: "down"
};

document.addEventListener("keydown", event => {
  const direction = directions[event.key];

  if (direction && !gameOver && !event.target.matches?.("input, textarea, select, [contenteditable]")) {
    event.preventDefault();
    move(direction);
  }
});

let touchStartX = 0;
let touchStartY = 0;
let trackingTouch = false;

board.addEventListener("touchstart", event => {
  trackingTouch = event.touches.length === 1;
  if (!trackingTouch) return;
  touchStartX = event.touches[0].clientX;
  touchStartY = event.touches[0].clientY;
}, { passive: true });

board.addEventListener("touchcancel", () => {
  trackingTouch = false;
});

board.addEventListener("touchend", event => {
  if (!trackingTouch) return;
  trackingTouch = false;
  const deltaX = event.changedTouches[0].clientX - touchStartX;
  const deltaY = event.changedTouches[0].clientY - touchStartY;

  if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) < 30) return;

  if (Math.abs(deltaX) > Math.abs(deltaY)) {
    move(deltaX > 0 ? "right" : "left");
  } else {
    move(deltaY > 0 ? "down" : "up");
  }
});

undoButton.addEventListener("click", undo);
newGameButton.addEventListener("click", newGame);
restartButton.addEventListener("click", newGame);

if (loadState()) {
  render();
} else {
  newGame();
}
renderRecords();