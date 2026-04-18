const PIECES = {
  K: "♔", Q: "♕", R: "♖", B: "♗", N: "♘", P: "♙",
  k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟"
};

const FILES = "abcdefgh";

const puzzles = [
  {
    title: "Комбинация 1: Двойной удар конем",
    description: "Белые начинают. Найди ход коня с выигрышем ферзя.",
    board: [
      "r...k..r",
      "ppp..ppp",
      "..n.....",
      "....q...",
      "...N....",
      "........",
      "PPP..PPP",
      "R...K..R"
    ],
    solution: [
      { side: "w", from: "d4", to: "f5" }
    ],
    hint: "Ищи прыжок коня с одновременной атакой ценных фигур."
  },
  {
    title: "Комбинация 2: Выигрыш ферзя ладьей",
    description: "Белые ходят. Найди точный ход ладьей с выигрышем ферзя.",
    board: [
      "....k...",
      "...q....",
      "........",
      "........",
      "...R....",
      "........",
      "........",
      "....K..."
    ],
    solution: [
      { side: "w", from: "d4", to: "d7" }
    ],
    hint: "Проверь вертикаль d: ладья может дойти до важной фигуры."
  },
  {
    title: "Комбинация 3: Размен с выигрышем ферзя",
    description: "Белые ходят. Найди последовательность: жертва ферзя, затем добор ферзя соперника.",
    board: [
      "...qr.k.",
      "........",
      "........",
      "........",
      "........",
      "........",
      "....Q...",
      "....R.K."
    ],
    solution: [
      { side: "w", from: "e2", to: "e8" },
      { side: "b", from: "d8", to: "e8" },
      { side: "w", from: "e1", to: "e8" }
    ],
    hint: "Иногда жертва ферзя выигрывает ферзя соперника в следующем ходе."
  },
  {
    title: "Комбинация 4: Промоция с идеей",
    description: "Белые ходят. Продвигай пешку точно и получай решающий перевес.",
    board: [
      "......k.",
      "......P.",
      "........",
      "........",
      "........",
      "........",
      ".....K..",
      "........"
    ],
    solution: [
      { side: "w", from: "g7", to: "g8" }
    ],
    hint: "Пешка на предпоследней горизонтали почти всегда тактический ресурс."
  }
];

const state = {
  puzzleIndex: 0,
  board: [],
  selected: null,
  solved: 0,
  streak: 0,
  drawMode: false,
  drawStart: null,
  drawnArrows: [],
  stepIndex: 0,
  solvedCurrent: false
};

const els = {
  board: document.getElementById("board"),
  hintArrowLayer: document.getElementById("hintArrowLayer"),
  drawArrowLayer: document.getElementById("drawArrowLayer"),
  puzzleTitle: document.getElementById("puzzleTitle"),
  puzzleDescription: document.getElementById("puzzleDescription"),
  solvedCount: document.getElementById("solvedCount"),
  streakCount: document.getElementById("streakCount"),
  lineStep: document.getElementById("lineStep"),
  feedback: document.getElementById("feedback"),
  hintBtn: document.getElementById("hintBtn"),
  resetBtn: document.getElementById("resetBtn"),
  nextBtn: document.getElementById("nextBtn"),
  toggleDrawBtn: document.getElementById("toggleDrawBtn"),
  clearDrawBtn: document.getElementById("clearDrawBtn"),
  arrowColor: document.getElementById("arrowColor")
};

function parseBoard(rows) {
  return rows.map((line) => line.split(""));
}

function toSquare(row, col) {
  return `${FILES[col]}${8 - row}`;
}

function fromSquare(square) {
  return {
    row: 8 - Number(square[1]),
    col: FILES.indexOf(square[0])
  };
}

function squarePiece(square) {
  const p = fromSquare(square);
  return state.board[p.row][p.col];
}

function isWhite(piece) {
  return piece >= "A" && piece <= "Z";
}

function setFeedback(text, type = "") {
  els.feedback.classList.remove("ok", "error");
  if (type) {
    els.feedback.classList.add(type);
  }
  els.feedback.textContent = text;
}

function updateStats() {
  els.solvedCount.textContent = String(state.solved);
  els.streakCount.textContent = String(state.streak);
  const total = puzzles[state.puzzleIndex].solution.filter((m) => m.side === "w").length;
  const done = Math.min(state.stepIndex, total);
  els.lineStep.textContent = `${done}/${total}`;
}

function pushRayMoves(list, row, col, dr, dc) {
  let r = row + dr;
  let c = col + dc;
  while (r >= 0 && r < 8 && c >= 0 && c < 8) {
    const target = state.board[r][c];
    const sq = toSquare(r, c);
    if (target === ".") {
      list.push(sq);
    } else {
      if (!isWhite(target)) {
        list.push(sq);
      }
      break;
    }
    r += dr;
    c += dc;
  }
}

function pseudoLegalMoves(from, piece) {
  const { row, col } = fromSquare(from);
  const moves = [];
  const lower = piece.toLowerCase();

  if (lower === "n") {
    const jumps = [[2,1],[2,-1],[-2,1],[-2,-1],[1,2],[1,-2],[-1,2],[-1,-2]];
    jumps.forEach(([dr, dc]) => {
      const r = row + dr;
      const c = col + dc;
      if (r < 0 || r > 7 || c < 0 || c > 7) return;
      const t = state.board[r][c];
      if (t === "." || !isWhite(t)) {
        moves.push(toSquare(r, c));
      }
    });
  }

  if (lower === "k") {
    for (let dr = -1; dr <= 1; dr += 1) {
      for (let dc = -1; dc <= 1; dc += 1) {
        if (!dr && !dc) continue;
        const r = row + dr;
        const c = col + dc;
        if (r < 0 || r > 7 || c < 0 || c > 7) continue;
        const t = state.board[r][c];
        if (t === "." || !isWhite(t)) moves.push(toSquare(r, c));
      }
    }
  }

  if (lower === "p") {
    const fwd = row - 1;
    if (fwd >= 0 && state.board[fwd][col] === ".") moves.push(toSquare(fwd, col));
    if (row === 6 && state.board[5][col] === "." && state.board[4][col] === ".") {
      moves.push(toSquare(4, col));
    }
    [[-1, -1], [-1, 1]].forEach(([dr, dc]) => {
      const r = row + dr;
      const c = col + dc;
      if (r < 0 || r > 7 || c < 0 || c > 7) return;
      const t = state.board[r][c];
      if (t !== "." && !isWhite(t)) moves.push(toSquare(r, c));
    });
  }

  if (lower === "b" || lower === "q") {
    pushRayMoves(moves, row, col, 1, 1);
    pushRayMoves(moves, row, col, 1, -1);
    pushRayMoves(moves, row, col, -1, 1);
    pushRayMoves(moves, row, col, -1, -1);
  }
  if (lower === "r" || lower === "q") {
    pushRayMoves(moves, row, col, 1, 0);
    pushRayMoves(moves, row, col, -1, 0);
    pushRayMoves(moves, row, col, 0, 1);
    pushRayMoves(moves, row, col, 0, -1);
  }
  return moves;
}

function canMove(from, to) {
  const piece = squarePiece(from);
  if (!piece || piece === "." || !isWhite(piece)) return false;
  return pseudoLegalMoves(from, piece).includes(to);
}

function movePiece(from, to) {
  const a = fromSquare(from);
  const b = fromSquare(to);
  const piece = state.board[a.row][a.col];
  state.board[a.row][a.col] = ".";
  state.board[b.row][b.col] = piece;
  if (piece === "P" && b.row === 0) {
    state.board[b.row][b.col] = "Q";
  }
}

function renderArrows(layer, arrows) {
  const lines = arrows.map((arrow, idx) => {
    const start = fromSquare(arrow.from);
    const end = fromSquare(arrow.to);
    const x1 = start.col * 100 + 50;
    const y1 = start.row * 100 + 50;
    const x2 = end.col * 100 + 50;
    const y2 = end.row * 100 + 50;
    return `<defs>
      <marker id="arrowHead${idx}" markerWidth="10" markerHeight="10" refX="7" refY="3.5" orient="auto">
        <path d="M0,0 L7,3.5 L0,7 Z" fill="${arrow.color}"></path>
      </marker>
    </defs>
    <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${arrow.color}" stroke-width="10" opacity="0.72" stroke-linecap="round" marker-end="url(#arrowHead${idx})"></line>`;
  }).join("");
  layer.innerHTML = lines;
}

function drawHintArrow() {
  const move = puzzles[state.puzzleIndex].solution[state.stepIndex];
  if (!move) return;
  renderArrows(els.hintArrowLayer, [{ from: move.from, to: move.to, color: "#ff6363" }]);
}

function clearHintArrow() {
  els.hintArrowLayer.innerHTML = "";
}

function renderBoard() {
  els.board.innerHTML = "";
  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      const square = document.createElement("button");
      square.type = "button";
      square.className = `square ${(row + col) % 2 === 0 ? "light" : "dark"}`;
      const name = toSquare(row, col);
      square.dataset.square = name;

      const piece = state.board[row][col];
      if (piece !== ".") square.textContent = PIECES[piece] ?? "";

      if (state.selected === name) {
        square.classList.add("selected");
      }
      if (state.selected && canMove(state.selected, name)) {
        square.classList.add("target");
      }

      if (col === 7) {
        const rank = document.createElement("span");
        rank.className = "coord rank";
        rank.textContent = String(8 - row);
        square.appendChild(rank);
      }
      if (row === 7) {
        const file = document.createElement("span");
        file.className = "coord file";
        file.textContent = FILES[col];
        square.appendChild(file);
      }

      square.addEventListener("click", onSquareClick);
      els.board.appendChild(square);
    }
  }
}

function finishPuzzle() {
  state.solvedCurrent = true;
  state.solved += 1;
  state.streak += 1;
  setFeedback("Задача решена! Отличная комбинация.", "ok");
  els.nextBtn.disabled = false;
  updateStats();
}

function runAutoMove(move) {
  movePiece(move.from, move.to);
  renderBoard();
}

function expectedWhiteMove() {
  const solution = puzzles[state.puzzleIndex].solution;
  let whiteIndex = 0;
  for (let i = 0; i < solution.length; i += 1) {
    if (solution[i].side === "w") {
      if (whiteIndex === state.stepIndex) {
        return solution[i];
      }
      whiteIndex += 1;
    }
  }
  return null;
}

function advanceAfterCorrectWhite() {
  const solution = puzzles[state.puzzleIndex].solution;
  const expected = expectedWhiteMove();
  if (!expected) {
    finishPuzzle();
    return;
  }

  const indexInLine = solution.indexOf(expected);
  state.stepIndex += 1;
  updateStats();
  const next = solution[indexInLine + 1];

  if (next && next.side === "b") {
    setFeedback("Верно! Ход соперника выполняется автоматически.");
    setTimeout(() => {
      runAutoMove(next);
      clearHintArrow();
      const nextWhite = expectedWhiteMove();
      if (!nextWhite) {
        finishPuzzle();
      } else {
        setFeedback("Продолжай комбинацию: снова ход белых.");
        updateStats();
      }
    }, 650);
    return;
  }

  const nextWhite = expectedWhiteMove();
  if (!nextWhite) {
    finishPuzzle();
  } else {
    setFeedback("Верно. Найди следующий лучший ход.");
    updateStats();
  }
}

function onSquareClick(event) {
  const clicked = event.currentTarget.dataset.square;

  if (state.drawMode) {
    if (!state.drawStart) {
      state.drawStart = clicked;
      setFeedback(`Стрелка: выбрана точка ${clicked}. Выберите конечное поле.`);
    } else {
      const color = els.arrowColor.value;
      state.drawnArrows.push({ from: state.drawStart, to: clicked, color });
      state.drawStart = null;
      renderArrows(els.drawArrowLayer, state.drawnArrows);
      setFeedback("Стрелка добавлена.");
    }
    return;
  }

  if (state.solvedCurrent) return;

  const piece = squarePiece(clicked);
  if (!state.selected) {
    if (piece !== "." && isWhite(piece)) {
      state.selected = clicked;
      renderBoard();
    }
    return;
  }

  if (clicked === state.selected) {
    state.selected = null;
    renderBoard();
    return;
  }

  if (piece !== "." && isWhite(piece)) {
    state.selected = clicked;
    renderBoard();
    return;
  }

  const from = state.selected;
  const to = clicked;
  state.selected = null;

  if (!canMove(from, to)) {
    setFeedback("Этот ход нарушает правила движения фигуры.", "error");
    renderBoard();
    return;
  }

  const expected = expectedWhiteMove();
  if (!expected || from !== expected.from || to !== expected.to) {
    state.streak = 0;
    updateStats();
    setFeedback("Ход легальный, но не лучший для решения задачи. Попробуйте снова.", "error");
    renderBoard();
    return;
  }

  movePiece(from, to);
  renderBoard();
  advanceAfterCorrectWhite();
}

function loadPuzzle(index) {
  state.puzzleIndex = index;
  state.board = parseBoard(puzzles[index].board);
  state.selected = null;
  state.stepIndex = 0;
  state.solvedCurrent = false;
  state.drawStart = null;
  state.drawnArrows = [];

  els.puzzleTitle.textContent = puzzles[index].title;
  els.puzzleDescription.textContent = puzzles[index].description;
  els.nextBtn.disabled = true;
  setFeedback("Ход белых: найди лучший ход.");
  clearHintArrow();
  renderArrows(els.drawArrowLayer, []);
  renderBoard();
  updateStats();
}

els.hintBtn.addEventListener("click", () => {
  drawHintArrow();
  setFeedback(puzzles[state.puzzleIndex].hint);
});

els.resetBtn.addEventListener("click", () => {
  loadPuzzle(state.puzzleIndex);
});

els.nextBtn.addEventListener("click", () => {
  const next = (state.puzzleIndex + 1) % puzzles.length;
  loadPuzzle(next);
});

els.toggleDrawBtn.addEventListener("click", () => {
  state.drawMode = !state.drawMode;
  state.drawStart = null;
  els.toggleDrawBtn.textContent = state.drawMode ? "Режим стрелок: вкл" : "Режим стрелок: выкл";
  setFeedback(state.drawMode ? "Режим стрелок включен. Кликни откуда и куда." : "Режим стрелок выключен.");
});

els.clearDrawBtn.addEventListener("click", () => {
  state.drawnArrows = [];
  state.drawStart = null;
  renderArrows(els.drawArrowLayer, []);
  setFeedback("Стрелки очищены.");
});

loadPuzzle(0);
