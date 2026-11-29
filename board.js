const board = document.querySelector("#board");
const size = 4;

for (let index = 0; index < size * size; index++) {
  const cell = document.createElement("div");
  cell.className = "cell";
  board.append(cell);
}
