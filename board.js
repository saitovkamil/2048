const board = document.querySelector("#board");
const size = 4;

const values = Array(size * size).fill(0);
const scoreDisplay = document.querySelector("#score");
let score = 0;

function spawnTiles(amount) {
  const emptyPositions = [];
  values.forEach((value, index) => {
    if (value === 0) emptyPositions.push(index);
  });
  for (let count = 0; count < amount && emptyPositions.length; count++) {
    const choice = Math.floor(Math.random() * emptyPositions.length);
    const [position] = emptyPositions.splice(choice, 1);
    values[position] = Math.random() < 0.9 ? 2 : 4;
  }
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

function move(direction) {
  let changed = false;

  for (let line = 0; line < size; line++) {
    const indexes = Array.from(
      { length: size },
      (_, position) => getIndex(line, position, direction)
    );

    const original = indexes.map(index => values[index]);
    const packed = [];

    for (let value of original) {
      if (!value) continue;
      while (packed.at(-1) === value) {
        value += packed.pop();
        score += value;
      }
      packed.push(value);
    }

    indexes.forEach((index, position) => {
      const value = packed[position] ?? 0;
      if (original[position] !== value) changed = true;
      values[index] = value;
    });
  }

  if (changed) {
    spawnTiles(1 + Math.floor(Math.random() * 2));
    render();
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

spawnTiles(1 + Math.floor(Math.random() * 3));
render();