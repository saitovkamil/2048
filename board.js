const board = document.querySelector("#board");
const size = 4;
const values = Array(size * size).fill(0);
const scoreDisplay = document.querySelector("#score");
let score = 0;
let isMoving = false;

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

function render() {
  values.forEach((value, index) => {
    cells[index].textContent = value || "";

    if (value) cells[index].dataset.value = value;
    else delete cells[index].dataset.value;
  });

  scoreDisplay.textContent = score;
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

async function animateMovement(paths) {
  cells.forEach(cell => {
    cell.getAnimations().forEach(animation => animation.cancel());
  });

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
  if (isMoving) return;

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
        const previous = packed.pop();

        tile.value += previous.value;
        tile.sources.push(...previous.sources);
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

  if (next.every((value, index) => value === values[index])) return;

  isMoving = true;

  try {
    await animateMovement(paths);

    values.splice(0, values.length, ...next);
    score += gained;

    const spawned = spawnTiles(1 + Math.floor(Math.random() * 2));

    render();
    animateTiles(merged, spawned);
  } finally {
    isMoving = false;
  }
}

const directions = {
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowUp: "up",
  ArrowDown: "down"
};

document.addEventListener("keydown", (event) => {
  const direction = directions[event.key];

  if (direction) {
    event.preventDefault();
    move(direction);
  }
});

let touchStartX = 0;
let touchStartY = 0;

board.addEventListener("touchstart", (event) => {
  touchStartX = event.touches[0].clientX;
  touchStartY = event.touches[0].clientY;
}, { passive: true });

board.addEventListener("touchend", (event) => {
  const deltaX = event.changedTouches[0].clientX - touchStartX;
  const deltaY = event.changedTouches[0].clientY - touchStartY;

  if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) < 30) return;

  if (Math.abs(deltaX) > Math.abs(deltaY)) {
    move(deltaX > 0 ? "right" : "left");
  } else {
    move(deltaY > 0 ? "down" : "up");
  }
});

spawnTiles(1 + Math.floor(Math.random() * 3));
render();