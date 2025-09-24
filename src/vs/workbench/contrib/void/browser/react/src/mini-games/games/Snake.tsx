import React, { useState, useEffect, useCallback, useRef } from 'react';

interface Position {
	x: number;
	y: number;
}

interface SnakeGameProps {
	onGameOver?: (score: number) => void;
	isPaused?: boolean;
}

const GRID_SIZE = 20;
const CELL_SIZE = 20;
const GAME_SPEED = 200; // ms between moves (5 moves per second)

export const SnakeGame: React.FC<SnakeGameProps> = ({ onGameOver, isPaused = false }) => {
	// Game state
	const [gameState, setGameState] = useState({
		snake: [{ x: 10, y: 10 }] as Position[],
		food: { x: 15, y: 15 } as Position,
		direction: { x: 1, y: 0 } as Position,
		score: 0,
		gameOver: false,
		isStarted: false
	});

	// Use refs for values that need to persist but don't need to trigger re-renders
	const nextDirectionRef = useRef<Position>({ x: 1, y: 0 });
	const gameLoopRef = useRef<number | null>(null);
	const containerRef = useRef<HTMLDivElement>(null);

	// Generate random food position
	const generateFood = useCallback((snake: Position[]): Position => {
		let newFood: Position;
		do {
			newFood = {
				x: Math.floor(Math.random() * GRID_SIZE),
				y: Math.floor(Math.random() * GRID_SIZE)
			};
		} while (snake.some(segment => segment.x === newFood.x && segment.y === newFood.y));
		return newFood;
	}, []);

	// Handle keyboard input
	const handleKeyPress = useCallback((e: KeyboardEvent) => {
		if (gameState.gameOver || isPaused) return;

		// Prevent default for arrow keys
		if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
			e.preventDefault();
			e.stopPropagation();
		}

		const key = e.key.toLowerCase();
		const currentDir = gameState.direction;

		// Start game on first key press
		if (!gameState.isStarted && ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(key)) {
			setGameState(prev => ({ ...prev, isStarted: true }));
		}

		// Update next direction based on input
		switch (key) {
			case 'arrowup':
			case 'w':
				if (currentDir.y === 0) {
					nextDirectionRef.current = { x: 0, y: -1 };
				}
				break;
			case 'arrowdown':
			case 's':
				if (currentDir.y === 0) {
					nextDirectionRef.current = { x: 0, y: 1 };
				}
				break;
			case 'arrowleft':
			case 'a':
				if (currentDir.x === 0) {
					nextDirectionRef.current = { x: -1, y: 0 };
				}
				break;
			case 'arrowright':
			case 'd':
				if (currentDir.x === 0) {
					nextDirectionRef.current = { x: 1, y: 0 };
				}
				break;
		}
	}, [gameState.gameOver, gameState.direction, gameState.isStarted, isPaused]);

	// Set up keyboard listener
	useEffect(() => {
		window.addEventListener('keydown', handleKeyPress);

		// Focus container on mount
		if (containerRef.current) {
			containerRef.current.focus();
		}

		return () => {
			window.removeEventListener('keydown', handleKeyPress);
		};
	}, [handleKeyPress]);

	// Game update function - single state update per frame
	const updateGame = useCallback(() => {
		setGameState(prevState => {
			if (!prevState.isStarted || prevState.gameOver || isPaused) {
				return prevState;
			}

			// Get the next direction
			const newDirection = nextDirectionRef.current;

			// Calculate new head position
			const newHead: Position = {
				x: prevState.snake[0].x + newDirection.x,
				y: prevState.snake[0].y + newDirection.y
			};

			// Check wall collision
			if (newHead.x < 0 || newHead.x >= GRID_SIZE || newHead.y < 0 || newHead.y >= GRID_SIZE) {
				if (onGameOver) {
					setTimeout(() => onGameOver(prevState.score), 0);
				}
				return { ...prevState, gameOver: true };
			}

			// Check self collision
			if (prevState.snake.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
				if (onGameOver) {
					setTimeout(() => onGameOver(prevState.score), 0);
				}
				return { ...prevState, gameOver: true };
			}

			// Create new snake with new head
			const newSnake = [newHead, ...prevState.snake];

			// Check food collision
			let newFood = prevState.food;
			let newScore = prevState.score;

			if (newHead.x === prevState.food.x && newHead.y === prevState.food.y) {
				// Ate food - don't remove tail, generate new food
				newScore = prevState.score + 10;
				newFood = generateFood(newSnake);
			} else {
				// No food - remove tail
				newSnake.pop();
			}

			// Return updated state
			return {
				...prevState,
				snake: newSnake,
				food: newFood,
				direction: newDirection,
				score: newScore
			};
		});
	}, [isPaused, onGameOver, generateFood]);

	// Game loop using requestAnimationFrame for smooth performance
	useEffect(() => {
		if (!gameState.isStarted || gameState.gameOver || isPaused) {
			return;
		}

		let lastUpdateTime = performance.now();
		let animationId: number;

		const gameLoop = (currentTime: number) => {
			const deltaTime = currentTime - lastUpdateTime;

			// Only update if enough time has passed
			if (deltaTime >= GAME_SPEED) {
				updateGame();
				lastUpdateTime = currentTime;
			}

			animationId = requestAnimationFrame(gameLoop);
		};

		// Start the game loop
		animationId = requestAnimationFrame(gameLoop);

		return () => {
			if (animationId) {
				cancelAnimationFrame(animationId);
			}
		};
	}, [gameState.isStarted, gameState.gameOver, isPaused, updateGame]);

	// Restart game
	const restartGame = useCallback(() => {
		setGameState({
			snake: [{ x: 10, y: 10 }],
			food: { x: 15, y: 15 },
			direction: { x: 1, y: 0 },
			score: 0,
			gameOver: false,
			isStarted: false
		});
		nextDirectionRef.current = { x: 1, y: 0 };
	}, []);

	return (
		<div
			ref={containerRef}
			className="snake-game-container"
			tabIndex={0}
			style={{
				display: 'flex',
				flexDirection: 'column',
				alignItems: 'center',
				justifyContent: 'center',
				height: '100%',
				backgroundColor: '#1e1e1e',
				color: '#ffffff',
				fontFamily: 'monospace',
				outline: 'none',
				userSelect: 'none'
			}}
		>
			<div style={{
				marginBottom: '20px',
				fontSize: '24px',
				fontWeight: 'bold'
			}}>
				Score: {gameState.score}
			</div>

			<div style={{
				position: 'relative',
				width: `${GRID_SIZE * CELL_SIZE}px`,
				height: `${GRID_SIZE * CELL_SIZE}px`,
				border: '2px solid #4a4a4a',
				backgroundColor: '#2a2a2a',
				boxShadow: '0 0 20px rgba(0, 0, 0, 0.5)'
			}}>
				{/* Render snake - use index in key for stability */}
				{gameState.snake.map((segment, index) => (
					<div
						key={`snake-${index}`}
						style={{
							position: 'absolute',
							left: `${segment.x * CELL_SIZE}px`,
							top: `${segment.y * CELL_SIZE}px`,
							width: `${CELL_SIZE - 2}px`,
							height: `${CELL_SIZE - 2}px`,
							backgroundColor: index === 0 ? '#00ff00' : '#00cc00',
							border: '1px solid #000',
							borderRadius: index === 0 ? '4px' : '2px',
							transition: 'none' // Remove transitions for better performance
						}}
					/>
				))}

				{/* Render food */}
				<div
					key="food"
					style={{
						position: 'absolute',
						left: `${gameState.food.x * CELL_SIZE}px`,
						top: `${gameState.food.y * CELL_SIZE}px`,
						width: `${CELL_SIZE - 2}px`,
						height: `${CELL_SIZE - 2}px`,
						backgroundColor: '#ff0000',
						border: '1px solid #000',
						borderRadius: '50%'
					}}
				/>

				{/* Start message */}
				{!gameState.isStarted && !gameState.gameOver && (
					<div style={{
						position: 'absolute',
						top: '50%',
						left: '50%',
						transform: 'translate(-50%, -50%)',
						textAlign: 'center',
						backgroundColor: 'rgba(0, 0, 0, 0.8)',
						padding: '20px',
						borderRadius: '8px'
					}}>
						<div style={{
							fontSize: '20px',
							marginBottom: '10px',
							color: '#ffffff'
						}}>
							Press any arrow key to start
						</div>
						<div style={{
							fontSize: '14px',
							color: '#888'
						}}>
							Use Arrow Keys or WASD
						</div>
					</div>
				)}
			</div>

			{/* Game Over */}
			{gameState.gameOver && (
				<div style={{
					marginTop: '20px',
					textAlign: 'center'
				}}>
					<div style={{
						fontSize: '28px',
						color: '#ff4444',
						marginBottom: '10px'
					}}>
						Game Over!
					</div>
					<button
						onClick={restartGame}
						style={{
							padding: '10px 20px',
							fontSize: '16px',
							backgroundColor: '#007acc',
							color: '#ffffff',
							border: 'none',
							borderRadius: '4px',
							cursor: 'pointer'
						}}
						onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#005a9e'}
						onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#007acc'}
					>
						Play Again
					</button>
				</div>
			)}

			{/* Paused */}
			{isPaused && !gameState.gameOver && (
				<div style={{
					position: 'absolute',
					top: '50%',
					left: '50%',
					transform: 'translate(-50%, -50%)',
					fontSize: '32px',
					color: '#ffff00',
					textShadow: '2px 2px 4px rgba(0, 0, 0, 0.8)',
					backgroundColor: 'rgba(0, 0, 0, 0.8)',
					padding: '10px 20px',
					borderRadius: '8px'
				}}>
					PAUSED
				</div>
			)}

			{/* Instructions */}
			{!gameState.gameOver && (
				<div style={{
					marginTop: '20px',
					fontSize: '14px',
					color: '#888',
					textAlign: 'center'
				}}>
					Use Arrow Keys or WASD to move
				</div>
			)}
		</div>
	);
};
