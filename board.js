const board = document.querySelector("#board");
const size = 4;

const values = Array(size * size).fill(0);
const emptyPositions = Array.from(values.keys());
const startingCount = 1 + Math.floor(Math.random() * 3);

for (let count = 0; count < startingCount; count++) {
  const choice = Math.floor(Math.random() * emptyPositions.length);
  const [position] = emptyPositions.splice(choice, 1);
  values[position] = Math.random() < 0.9 ? 2 : 4;
}

for (const value of values) {
  const cell = document.createElement("div");
  cell.className = "cell";
  if (value > 0) {
    cell.dataset.value = value;
    cell.textContent = value;
  }
  board.append(cell);
}
