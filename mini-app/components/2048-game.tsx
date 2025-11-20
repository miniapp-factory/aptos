"use client";

import { useEffect, useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Share } from "@/components/share";
import { url } from "@/lib/metadata";

const GRID_SIZE = 4;
const WIN_VALUE = 2048;

function createEmptyGrid(): number[][] {
  return Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(0));
}

function addRandomTile(grid: number[][]): number[][] {
  const emptyCells: [number, number][] = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (grid[r][c] === 0) emptyCells.push([r, c]);
    }
  }
  if (emptyCells.length === 0) return grid;
  const [r, c] = emptyCells[Math.floor(Math.random() * emptyCells.length)];
  const value = Math.random() < 0.9 ? 2 : 4;
  const newGrid = grid.map(row => row.slice());
  newGrid[r][c] = value;
  return newGrid;
}

function compress(row: number[]): number[] {
  const newRow = row.filter(v => v !== 0);
  while (newRow.length < GRID_SIZE) newRow.push(0);
  return newRow;
}

function merge(row: number[]): { mergedRow: number[]; scoreDelta: number } {
  const newRow = row.slice();
  let scoreDelta = 0;
  for (let i = 0; i < GRID_SIZE - 1; i++) {
    if (newRow[i] !== 0 && newRow[i] === newRow[i + 1]) {
      newRow[i] *= 2;
      newRow[i + 1] = 0;
      scoreDelta += newRow[i];
    }
  }
  return { mergedRow: compress(newRow), scoreDelta };
}

function moveLeft(grid: number[][]): { newGrid: number[][]; scoreDelta: number } {
  let scoreDelta = 0;
  const newGrid = grid.map(row => {
    const compressed = compress(row);
    const { mergedRow, scoreDelta: delta } = merge(compressed);
    scoreDelta += delta;
    return mergedRow;
  });
  return { newGrid, scoreDelta };
}

function moveRight(grid: number[][]): { newGrid: number[][]; scoreDelta: number } {
  const reversed = grid.map(row => row.slice().reverse());
  const { newGrid: moved, scoreDelta } = moveLeft(reversed);
  const restored = moved.map(row => row.slice().reverse());
  return { newGrid: restored, scoreDelta };
}

function transpose(grid: number[][]): number[][] {
  return grid[0].map((_, i) => grid.map(row => row[i]));
}

function moveUp(grid: number[][]): { newGrid: number[][]; scoreDelta: number } {
  const transposed = transpose(grid);
  const { newGrid: moved, scoreDelta } = moveLeft(transposed);
  const restored = transpose(moved);
  return { newGrid: restored, scoreDelta };
}

function moveDown(grid: number[][]): { newGrid: number[][]; scoreDelta: number } {
  const transposed = transpose(grid);
  const { newGrid: moved, scoreDelta } = moveRight(transposed);
  const restored = transpose(moved);
  return { newGrid: restored, scoreDelta };
}

function canMove(grid: number[][]): boolean {
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (grid[r][c] === 0) return true;
      if (c < GRID_SIZE - 1 && grid[r][c] === grid[r][c + 1]) return true;
      if (r < GRID_SIZE - 1 && grid[r][c] === grid[r + 1][c]) return true;
    }
  }
  return false;
}

export default function Game2048() {
  const [grid, setGrid] = useState<number[][]>(createEmptyGrid());
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [win, setWin] = useState(false);

  const resetGame = useCallback(() => {
    let newGrid = createEmptyGrid();
    newGrid = addRandomTile(newGrid);
    newGrid = addRandomTile(newGrid);
    setGrid(newGrid);
    setScore(0);
    setGameOver(false);
    setWin(false);
  }, []);

  useEffect(() => {
    resetGame();
  }, [resetGame]);

  const handleMove = useCallback(
    (direction: "up" | "down" | "left" | "right") => {
      if (gameOver) return;
      let moveResult;
      switch (direction) {
        case "up":
          moveResult = moveUp(grid);
          break;
        case "down":
          moveResult = moveDown(grid);
          break;
        case "left":
          moveResult = moveLeft(grid);
          break;
        case "right":
          moveResult = moveRight(grid);
          break;
      }
      if (!moveResult) return;
      const { newGrid, scoreDelta } = moveResult;
      if (JSON.stringify(newGrid) !== JSON.stringify(grid)) {
        setGrid(addRandomTile(newGrid));
        setScore(prev => prev + scoreDelta);
      }
    },
    [grid, gameOver]
  );

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      switch (e.key) {
        case "ArrowUp":
          handleMove("up");
          break;
        case "ArrowDown":
          handleMove("down");
          break;
        case "ArrowLeft":
          handleMove("left");
          break;
        case "ArrowRight":
          handleMove("right");
          break;
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [handleMove]);

  useEffect(() => {
    if (grid.flat().some(v => v >= WIN_VALUE)) setWin(true);
  }, [grid]);

  useEffect(() => {
    if (!canMove(grid)) setGameOver(true);
  }, [grid]);

  const shareText = `I just scored ${score} points in 2048! Check it out: ${url}`;

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="grid grid-cols-4 gap-2">
        {grid.flat().map((value, idx) => (
          <div
            key={idx}
            className={`flex items-center justify-center h-16 w-16 rounded-md text-2xl font-bold ${
              value
                ? `bg-${value % 2 === 0 ? "blue" : "green"}-200`
                : "bg-gray-200"
            }`}
          >
            {value || ""}
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        <Button onClick={() => handleMove("up")}>↑</Button>
        <Button onClick={() => handleMove("down")}>↓</Button>
        <Button onClick={() => handleMove("left")}>←</Button>
        <Button onClick={() => handleMove("right")}>→</Button>
      </div>
      <div className="flex flex-col items-center gap-2">
        <span className="text-xl">Score: {score}</span>
        {win && <span className="text-green-600">You win!</span>}
        {gameOver && <span className="text-red-600">Game Over</span>}
        {(win || gameOver) && (
          <Button onClick={resetGame}>Restart</Button>
        )}
        {(win || gameOver) && (
          <Share text={shareText} />
        )}
      </div>
    </div>
  );
}
