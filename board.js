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

function moveLeft() {
  let changed = false;
  for (let start = 0; start < values.length; start += size) {
    const row = values.slice(start, start + size);
    const packed = [];
    for (let value of row) {
      if (!value) continue;
      while (packed.at(-1) === value) {
        value += packed.pop();
        score += value;
      }
      packed.push(value);
    }
    for (let column = 0; column < size; column++) {
      const value = packed[column] ?? 0;
      if (row[column] !== value) changed = true;
      values[start + column] = value;
    }
  }
  if (changed) {
    spawnTiles(1 + Math.floor(Math.random() * 2));
    render();
  }
}

document.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft") {
    event.preventDefault();
    moveLeft();
  }
});

spawnTiles(1 + Math.floor(Math.random() * 3));
render();
